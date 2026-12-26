from pathlib import Path
s=Path('index.html').read_text().replace('data-width="1920" data-height="1080"','data-width="1080" data-height="1920"')
s=s.replace('</style>','''
#main,.full{width:1080px;height:1920px}
#browser{top:513px;left:-400px}
#voice{flex-direction:column;gap:95px}
#title{text-align:center}
#lock{margin-top:600px;font-size:85px}
#final h1{font-size:96px}
#last{top:820px;font-size:118px;line-height:1.06}
#plane{top:240px;width:1080px;height:550px}
#dot{left:485px;top:905px}
#rows{zoom:1.1}
#final{background-size:auto 100%}
</style>''')
for a,b in [('847,y:272,scale:1.83','561,y:145,scale:1.12'),('1.74,x:810,y:240','1.18,x:589,y:158'),('scale:.91','scale:.52'),('1.82,x:-902,y:300','1.19,x:-581,y:120'),('1.53,x:-743,y:-129','1.16,x:-568,y:-60'),('-1010,y:145,scale:2.08','-562,y:56,scale:1.15'),('-1065,y:168,scale:2.19','-577,y:71,scale:1.18'),('1.37,x:-663,y:-204','1.16,x:-568,y:-80'),('y:-1080','y:-1920'),('891,y:-402,scale:1.99','556,y:-179,scale:1.11'),('1003,y:-450,scale:2.24','587,y:-198,scale:1.17'),('x:259,y:17','x:191,y:42'),('scale:1.98','scale:1.18'),('The last word is','The last word<br>is'),('scale:1.5,...pts','scale:2.2,...pts')]:
 s=s.replace(a,b)
Path('portrait.html').write_text(s)
