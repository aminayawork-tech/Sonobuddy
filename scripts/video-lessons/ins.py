s=open('course.js').read();m='/*KNOB*/';a,_,b=s.split(m);open('course.js','w').write(a+m+open('knob.js').read()+m+b)
