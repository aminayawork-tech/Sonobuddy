s=open('course.js').read()
for m,f in (('/*KNOB*/','knob.js'),('/*RVT1*/','rvt1.js'),('/*RVT2*/','rvt2.js'),('/*RVT3*/','rvt3.js'),('/*RVT4*/','rvt4.js'),('/*RVT5*/','rvt5.js'),('/*RVT6*/','rvt6.js'),('/*RVT7*/','rvt7.js'),('/*RVT8*/','rvt8.js'),('/*RVT9*/','rvt9.js'),('/*RVT10*/','rvt10.js'),('/*RVT11*/','rvt11.js'),('/*RVT12*/','rvt12.js'),('/*RVT13*/','rvt13.js'),('/*RVT14*/','rvt14.js'),('/*RVT15*/','rvt15.js'),('/*RVT16*/','rvt16.js'),('/*RVT17*/','rvt17.js'),('/*RVT18*/','rvt18.js'),('/*RVT19*/','rvt19.js'),('/*RVT20*/','rvt20.js'),('/*RVT21*/','rvt21.js'),('/*RVT22*/','rvt22.js'),('/*RVT23*/','rvt23.js'),('/*RVT24*/','rvt24.js'),('/*RVT25*/','rvt25.js'),('/*RVT26*/','rvt26.js'),('/*RVT27*/','rvt27.js')):
    a,_,b=s.split(m);s=a+m+open(f).read()+m+b
open('course.js','w').write(s)
