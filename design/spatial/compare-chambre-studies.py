"""Publish like-for-like E1 contact sheets and the exact Cycles evidence behind them."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

root=Path(__file__).resolve().parents[2]
work=root/'.cache/spatial/archviz-c182217/interior'
evidence=root/'docs/architectural-excellence/evidence/interior'
evidence.mkdir(parents=True,exist_ok=True)
with (work/'A0302.blend').open('rb') as f:
    final_sha=hashlib.file_digest(f,'sha256').hexdigest()
reports=[]
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',18)
for room in ('bedroom-1','bath-1','bath-2'):
    labels=('c182217','Étude 01','Chambre et Bain')
    canvas=Image.new('RGB',(1440,375),'#efece2')
    d=ImageDraw.Draw(canvas)
    cameras=[]
    records=[]
    for n,(stage,label) in enumerate(zip(('study-before','study-after','study-production'),labels)):
        prefix=work/stage/('A0302-'+room)
        record=json.loads(prefix.with_suffix('.render.json').read_text())
        cameras.append(record['camera'])
        img=Image.open(prefix.with_suffix('.png')).convert('RGB')
        assert img.size==(800,550) and record['samples']==24 and record['renderer']=='Cycles'
        if n==2: assert record['sourceSha256']==final_sha
        output=evidence/(room+'-'+('baseline','draft','result')[n]+'.webp')
        img.save(output,quality=94,method=6)
        with output.open('rb') as stream:
            digest=hashlib.file_digest(stream,'sha256').hexdigest()
        records.append({'stage':stage,'image':output.name,'webpSha256':digest,**record})
        canvas.paste(img.resize((480,330),Image.Resampling.LANCZOS),(480*n,0))
        d.text((480*n+12,341),label,font=font,fill='#25362f')
    assert cameras[0]==cameras[1]==cameras[2],room
    canvas.save(evidence/(room+'-study.webp'),quality=93,method=6)
    reports.append({'room':room,'frames':records})
(evidence/'studies.json').write_text(json.dumps(reports,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
