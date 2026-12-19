import os,base64,json
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def file(n):return open(n).read()
def encode(n):return base64.b64encode(open(n,'rb').read()).decode()
s=file('index.html').replace('<!--UI-->',file('hud.html'))
for f in ['body','display','mono']:s=s.replace('@'+f+'@',encode(f+'.ttf'))
s=s.replace('/*THREE*/',file('three.min.js')).replace('/*GAME*/',(file('game.js')+file('motion.js')).replace('/*MODEL*/',file('joints.json')))
s=s.replace('<!--LICENSES-->','<!--'+'\n'.join(file(f) for f in sorted(os.listdir()) if f.endswith('.txt')).replace('--','- -')+'-->')
open('../Window-Playing-IX.html','w').write(s)
