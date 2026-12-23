import SwiftUI
import UserNotifications
import WebKit

class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        Self.purgeStaleWebViewCacheOnce()
        // Receive notification taps (and show banners while the app is open).
        UNUserNotificationCenter.current().delegate = self

        // Permission is asked from the web layer (onboarding's "Turn on
        // updates", or the menu) via the "enablePush" message, not at launch.
        // Already-allowed devices register every launch so the token stays fresh.
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            guard settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional else { return }
            DispatchQueue.main.async {
                UIApplication.shared.registerForRemoteNotifications()
            }
        }
        return true
    }

    /// The latest APNs token, handed to the web layer so it can save the
    /// person's notification topics against it.
    static var lastToken: String?

    /// A page a tapped notification asked for (e.g. "/articles/some-slug"),
    /// kept until the web view is ready to open it. A tap can launch the app
    /// before the web view exists, so the web view also checks this on load.
    static var pendingPath: String?

    /// Show the banner even when the app is already open.
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        completionHandler([.banner, .list, .sound])
    }

    /// A notification was tapped: open the page its "url" points to.
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse,
        withCompletionHandler completionHandler: @escaping () -> Void
    ) {
        if let path = response.notification.request.content.userInfo["url"] as? String,
           path.hasPrefix("/"), !path.hasPrefix("//") {
            Self.pendingPath = path
            DispatchQueue.main.async {
                NotificationCenter.default.post(name: .sbOpenPath, object: path)
            }
        }
        completionHandler()
    }

    /// Ask for notification permission, then register for pushes.
    static func requestPush() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound]) { granted, _ in
            guard granted else { return }
            DispatchQueue.main.async {
                UIApplication.shared.registerForRemoteNotifications()
            }
        }
    }

    /// Older builds cached HTTP responses for the app's custom URL schemes
    /// before those responses declared `Cache-Control: no-store`, including
    /// 404s for pathology images that didn't exist yet at the time. Because
    /// WKWebView's cache lives in the app's persistent container, that stale
    /// 404 survives a normal App Store/TestFlight update and keeps hiding
    /// images that are now bundled — only a full delete+reinstall would clear
    /// it otherwise. Run once per install to purge just the HTTP cache
    /// layers; localStorage (onboarding state, quick-access picks, the
    /// share-unlock flag) is untouched.
    private static func purgeStaleWebViewCacheOnce() {
        let key = "purgedStaleWebViewCache_v1"
        guard !UserDefaults.standard.bool(forKey: key) else { return }
        let types: Set<String> = [WKWebsiteDataTypeDiskCache, WKWebsiteDataTypeMemoryCache]
        WKWebsiteDataStore.default().removeData(ofTypes: types, modifiedSince: .distantPast) {
            UserDefaults.standard.set(true, forKey: key)
        }
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        let token = deviceToken.map { String(format: "%02.2hhx", $0) }.joined()
        Self.lastToken = token
        NotificationCenter.default.post(name: .sbPushToken, object: token)
        Task { await Self.saveToken(token) }
    }

    private static func saveToken(_ token: String) async {
        guard let url = URL(string: "https://www.sonobuddy.com/api/push/apns-token/") else { return }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["token": token])
        _ = try? await URLSession.shared.data(for: req)
    }
}

extension Notification.Name {
    static let sbPushToken = Notification.Name("sbPushToken")
    static let sbOpenPath = Notification.Name("sbOpenPath")
}

@main
struct SonoBuddyApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate
    @StateObject private var purchaseManager = PurchaseManager.shared

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(purchaseManager)
                .preferredColorScheme(.dark)
                .task { await purchaseManager.checkStatus() }
        }
    }
}
