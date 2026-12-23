import SwiftUI
import WebKit
import LinkPresentation
import StoreKit

/// Supplies the share sheet's link preview explicitly instead of letting it
/// fetch og:image from the App Store page — that fetch is what was showing a
/// generic Safari/compass icon instead of the app icon.
final class AppStoreShareSource: NSObject, UIActivityItemSource {
    private let url: URL
    private let title: String

    init(url: URL, title: String) {
        self.url = url
        self.title = title
    }

    func activityViewControllerPlaceholderItem(_ activityViewController: UIActivityViewController) -> Any {
        url
    }

    func activityViewController(_ activityViewController: UIActivityViewController, itemForActivityType activityType: UIActivity.ActivityType?) -> Any? {
        url
    }

    func activityViewController(_ activityViewController: UIActivityViewController, subjectForActivityType activityType: UIActivity.ActivityType?) -> String {
        title
    }

    func activityViewControllerLinkMetadata(_ activityViewController: UIActivityViewController) -> LPLinkMetadata? {
        let metadata = LPLinkMetadata()
        metadata.title = title
        metadata.url = url
        metadata.originalURL = url
        if let icon = UIImage(named: "ShareIcon") {
            // iconProvider alone renders small with heavy system padding, like a
            // home-screen icon badge. imageProvider gets treated as a full preview
            // photo instead and fills the card edge-to-edge — set both so the
            // share sheet always has something to show full-bleed.
            metadata.iconProvider = NSItemProvider(object: icon)
            metadata.imageProvider = NSItemProvider(object: icon)
        }
        return metadata
    }
}

struct WebView: UIViewRepresentable {
    let url: URL
    let purchaseManager: PurchaseManager

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true

        config.setURLSchemeHandler(WebAppSchemeHandler(), forURLScheme: "sono-web")

        // Inject premium flag before the page parses any JS so usePremium() reads it synchronously
        let isPremium = purchaseManager.isPremium
        let premiumScript = WKUserScript(
            source: "window.__isPremium = \(isPremium ? "true" : "false");",
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        )
        config.userContentController.addUserScript(premiumScript)

        // TestFlight and Xcode builds use the sandbox receipt. Flag them so the
        // web layer files their analytics (including free sandbox "purchases")
        // separately instead of mixing them into real App Store numbers.
        if Bundle.main.appStoreReceiptURL?.lastPathComponent == "sandboxReceipt" {
            config.userContentController.addUserScript(WKUserScript(
                source: "window.__sbSandbox = true;",
                injectionTime: .atDocumentStart,
                forMainFrameOnly: true
            ))
        }

        // Register the native message handler (purchase / restore actions from JS)
        config.userContentController.add(context.coordinator, name: "sonobuddy")

        let webView = WKWebView(frame: .zero, configuration: config)
        context.coordinator.webView = webView
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = false
        webView.customUserAgent = "SonoBuddyApp/iOS"
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.isOpaque = true
        let pageColor = UIColor(red: 15/255, green: 23/255, blue: 42/255, alpha: 1)
        webView.backgroundColor = pageColor
        webView.scrollView.backgroundColor = pageColor

        webView.load(URLRequest(url: url))
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        // When premium is granted mid-session (purchase or checkStatus result),
        // notify the web layer so it unlocks without requiring a page reload.
        if purchaseManager.isPremium, !context.coordinator.didNotifyPremium {
            context.coordinator.didNotifyPremium = true
            webView.evaluateJavaScript("window.__onPremiumUnlocked?.()") { _, _ in }
        }
    }

    static func dismantleUIView(_ uiView: WKWebView, coordinator: Coordinator) {
        uiView.configuration.userContentController.removeScriptMessageHandler(forName: "sonobuddy")
    }

    func makeCoordinator() -> Coordinator {
        Coordinator()
    }

    class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        // window.open(...) (used by the Jobs "apply" links) asks WKWebView to
        // create a new web view via this delegate method — without it, the
        // request is silently dropped and tapping the link does nothing.
        // Hand it to Safari instead of creating a second WKWebView.
        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = navigationAction.request.url {
                UIApplication.shared.open(url)
            }
            return nil
        }

        var didNotifyPremium = false
        weak var webView: WKWebView?
        private var tokenObserver: NSObjectProtocol?
        private var openObserver: NSObjectProtocol?

        override init() {
            super.init()
            // Hand each new APNs token to the web layer (it saves the topics).
            tokenObserver = NotificationCenter.default.addObserver(forName: .sbPushToken, object: nil, queue: .main) { [weak self] note in
                guard let token = note.object as? String else { return }
                self?.deliverToken(token)
            }
            // A tapped notification asks for a page (the daily tip's article,
            // jobs near you): open it inside the app.
            openObserver = NotificationCenter.default.addObserver(forName: .sbOpenPath, object: nil, queue: .main) { [weak self] _ in
                self?.openPendingPath()
            }
        }

        deinit {
            if let tokenObserver { NotificationCenter.default.removeObserver(tokenObserver) }
            if let openObserver { NotificationCenter.default.removeObserver(openObserver) }
        }

        /// Open the page a notification asked for, inside the bundled app
        /// (sono-web:///articles/slug/). Pages are folders in the bundle, so the
        /// path gets a trailing slash before any query string.
        func openPendingPath() {
            guard let webView, let path = AppDelegate.pendingPath else { return }
            AppDelegate.pendingPath = nil
            let parts = path.split(separator: "?", maxSplits: 1).map(String.init)
            var route = parts[0]
            if !route.hasSuffix("/") { route += "/" }
            let query = parts.count > 1 ? "?\(parts[1])" : ""
            if let url = URL(string: "sono-web://\(route)\(query)") {
                webView.load(URLRequest(url: url))
            }
        }

        private func deliverToken(_ token: String) {
            // Tokens are hex, so they are safe inside the JS string.
            guard token.allSatisfy({ $0.isHexDigit }) else { return }
            webView?.evaluateJavaScript("window.__onPushToken?.('\(token)')") { _, _ in }
        }

        // After each page load, re-send the current token so topic changes
        // made in this session are saved against it.
        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            if let token = AppDelegate.lastToken { deliverToken(token) }
            // A tap that launched the app arrives before the web view exists.
            if AppDelegate.pendingPath != nil { openPendingPath() }
        }

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == "sonobuddy",
                  let body = message.body as? [String: Any],
                  let action = body["action"] as? String else { return }
            let webView = message.webView

            if action == "share" {
                presentShareSheet(webView: webView)
                return
            }

            // Turn on notifications: asked only when the person chooses topics.
            if action == "getPushToken" {
                if let token = AppDelegate.lastToken { deliverToken(token) }
                return
            }
            if action == "enablePush" {
                AppDelegate.requestPush()
                if let token = AppDelegate.lastToken { deliverToken(token) }
                return
            }

            // Native "Rate SonoBuddy" sheet. The web side decides when (happy
            // moments, engaged users, long cooldown); Apple decides whether it
            // actually shows (max 3 times a year, never in TestFlight).
            if action == "requestReview" {
                let activeScene = UIApplication.shared.connectedScenes
                    .first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene
                if let scene = webView?.window?.windowScene ?? activeScene {
                    SKStoreReviewController.requestReview(in: scene)
                }
                return
            }

            Task { @MainActor in
                let wasPremium = PurchaseManager.shared.isPremium
                do {
                    switch action {
                    case "purchase":
                        try await PurchaseManager.shared.purchase()
                    case "purchaseDiscount":
                        try await PurchaseManager.shared.purchaseDiscount()
                    case "restore":
                        try await PurchaseManager.shared.restore()
                    default:
                        return
                    }
                    if PurchaseManager.shared.isPremium {
                        didNotifyPremium = true
                        // Passing which action succeeded lets the web side record
                        // a completed purchase — but only for a real free → Pro
                        // change. Cancelling the sheet while already Pro, or
                        // StoreKit re-delivering an already-owned purchase, both
                        // land here too and were being counted as new sales.
                        let js = wasPremium
                            ? "window.__onPremiumUnlocked?.()"
                            : "window.__onPremiumUnlocked?.('\(action)')"
                        webView?.evaluateJavaScript(js) { _, _ in }
                    } else if action == "restore" {
                        // Restore found nothing. Say so — silence here was why
                        // people tapped Restore Purchase over and over.
                        webView?.evaluateJavaScript("window.__onPurchaseError?.('No previous purchase was found for this Apple ID. If you bought SonoBuddy Pro before, sign in with that Apple ID and try again.', 'restore_none')") { _, _ in }
                    } else {
                        // They closed the App Store sheet. Lets the button reset
                        // right away and the web side count the cancel.
                        webView?.evaluateJavaScript("window.__onPurchaseCancelled?.()") { _, _ in }
                    }
                } catch {
                    // A silent failure here reads to the user as "the button did
                    // nothing," which is exactly what drives someone to tap
                    // Restore Purchase over and over — surface it instead.
                    let message = (error as? PurchaseError)?.message ?? "Something went wrong — please try again."
                    let escaped = message.replacingOccurrences(of: "'", with: "\\'")
                    var code = "error"
                    if let purchaseError = error as? PurchaseError {
                        switch purchaseError {
                        case .productNotFound: code = "unavailable"
                        case .verificationFailed: code = "verification"
                        case .pending: code = "pending"
                        case .unknown: code = "error"
                        }
                    }
                    webView?.evaluateJavaScript("window.__onPurchaseError?.('\(escaped)', '\(code)')") { _, _ in }
                }
            }
        }

        /// Presents the system share sheet for the App Store listing. Calls back
        /// into JS only when the user actually completes a share (picks a
        /// target) — cancelling leaves the paywall's share offer untouched so
        /// they can try again, rather than silently unlocking the discount for
        /// someone who backed out.
        @MainActor
        private func presentShareSheet(webView: WKWebView?) {
            guard let presenter = Self.topViewController() else { return }
            let text = "I've been using SonoBuddy for ultrasound reference on the job — measurements, protocols, calculators, and pathology, all offline. Worth a look:"
            let url = URL(string: "https://apps.apple.com/us/app/sonobuddy-pro/id6761020726")!
            let linkSource = AppStoreShareSource(url: url, title: "SonoBuddy — Ultrasound Reference")
            let activity = UIActivityViewController(activityItems: [text, linkSource], applicationActivities: nil)
            if let popover = activity.popoverPresentationController {
                popover.sourceView = presenter.view
                popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.maxY, width: 0, height: 0)
                popover.permittedArrowDirections = []
            }
            activity.completionWithItemsHandler = { _, completed, _, _ in
                guard completed else { return }
                webView?.evaluateJavaScript("window.__onShareCompleted?.()") { _, _ in }
            }
            presenter.present(activity, animated: true)
        }

        private static func topViewController() -> UIViewController? {
            guard let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
                  let root = scene.windows.first(where: { $0.isKeyWindow })?.rootViewController else {
                return nil
            }
            var top = root
            while let presented = top.presentedViewController { top = presented }
            return top
        }

        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = navigationAction.request.url else { decisionHandler(.allow); return }
            let scheme = url.scheme ?? ""
            if (scheme == "http" || scheme == "https") && navigationAction.navigationType == .linkActivated {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
                return
            }
            // mailto:/tel:/sms: can't be loaded by WKWebView — letting them
            // through fails the navigation and drops the user on the offline
            // screen. Hand them to the system instead.
            if ["mailto", "tel", "sms", "facetime"].contains(scheme) {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            let html = """
            <html>
            <head><meta name='viewport' content='width=device-width, initial-scale=1'>
            <style>
            * { box-sizing: border-box; }
            body { background: #0F172A; color: #94A3B8; font-family: -apple-system, sans-serif;
                   display: flex; flex-direction: column; align-items: center; justify-content: center;
                   height: 100vh; margin: 0; text-align: center; padding: 32px; }
            h2 { color: #F1F5F9; font-size: 22px; margin: 0 0 10px; }
            p  { font-size: 14px; line-height: 1.6; margin: 0 0 28px; max-width: 280px; }
            button { background: #0EA5E9; color: #fff; border: none; border-radius: 12px;
                     padding: 14px 32px; font-size: 16px; font-weight: 600; -webkit-appearance: none; }
            </style></head>
            <body>
            <h2>You're Offline</h2>
            <p>Open SonoBuddy once with a connection and all content will be available offline.</p>
            <button onclick="window.location.reload()">Try Again</button>
            </body></html>
            """
            webView.loadHTMLString(html, baseURL: nil)
        }
    }
}
