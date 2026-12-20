from pathlib import Path
from PIL import Image
dst=Path("..")
dst.mkdir(exist_ok=True)
for name in ['front','terminal','books','puzzle']+['turn%02d'%i for i in range(1,72)]:
 data=Path('raw',name+'.rgba').read_bytes()
 n=int((len(data)/4)**.5)
 Image.frombytes('RGBA',(n,n),data).save(dst/(name+'.webp'),quality=90 if name[:4]!='turn' else 78,method=4)
print(sum(p.stat().st_size for p in dst.glob("*.webp")))

