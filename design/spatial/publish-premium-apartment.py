"""Publish the validated A0302 tier records or progressive images after rendering."""
import argparse
import hashlib
import json
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

root = Path(__file__).resolve().parents[2]
work = root / '.cache/spatial/premium-93329f9/interior'
evidence = root / 'docs/premium-upgrade/evidence'
public = root / 'apps/web/public/spatial-flagships'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('stage',choices=('models','panoramas'))
parser.add_argument('--source-dir',type=Path,default=work)
parser.add_argument('--evidence-dir',type=Path,default=evidence)
parser.add_argument('--previous-plates',type=Path,default=root/'.cache/spatial/quality-closure/interior-v3')
parser.add_argument('--previous-label',default='93329f9  /  previous')
parser.add_argument('--current-label',default='A0302  /  premium atelier')
args = parser.parse_args()
work = args.source_dir.resolve()
evidence = args.evidence_dir.resolve()
source = work / 'A0302.blend'

def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))

def write(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,indent=2,ensure_ascii=False)+'\n',encoding='utf8')

def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()

source_hash = digest(source)
restored = read(evidence/'restore-A0302.json')
assert restored['sourceSha256'] == source_hash and restored['reopened']
if args.stage=='models':
    staging = work/'delivery'
    record = next(m for m in read(staging/'production-report.json')['models'] if m['name']=='A0302')
    assert record['validation']['numErrors']==0
    tier_names = ['A0302.glb','A0302-balanced.glb','A0302-light.glb']
    tier_records=[]
    for name in tier_names:
        path = staging/name
        assert path.stat().st_size > 0
        tier_records.append(dict(file=name,bytes=path.stat().st_size,sha256=digest(path)))
        shutil.copyfile(path,public/name)
    manifest=read(public/'production-report.json')
    manifest['models'] = [record if model['name']=='A0302' else model for model in manifest['models']]
    record['sourceSha256']=source_hash
    write(public/'production-report.json',manifest)
    write(evidence/'a0302-models.json',dict(sourceSha256=source_hash,tiers=tier_records,changes=read(work/'premium-interior.json')))
    credit=public/'CREDITS.md'
    marker='## A0302 premium atelier'
    lines=[marker,'','Captured furniture and textile sources from Poly Haven under CC0.']
    for asset in read(Path(__file__).with_name('premium-interior-assets.lock.json'))['assets']:
        lines.append(f"- {asset['name']} — {', '.join(asset['authors'])}. [Source]({asset['source']}) · [CC0]({asset['license_url']}).")
    lines.extend(['','Linen and jacquard reflectance maps were locally dyed. UVs and captured normal and roughness maps are retained. Placement, fixture assemblies, cloth simulation and lighting by ARVESSA.'])
    if marker not in credit.read_text(encoding='utf8'):
        with credit.open('a',encoding='utf8') as stream: stream.write('\n'+'\n'.join(lines)+'\n')
else:
    names = read(root/'apps/web/src/features/spatial/a0302-tour.json')
    hires = public/'tour/hires'
    hires.mkdir(parents=True,exist_ok=True)
    comparisons=[]
    for name in names:
        detail_record=work/'tour-4k'/(name+'.json')
        if not detail_record.exists(): continue
        detail=read(detail_record)
        regular=read(work/'tour'/(name+'.json'))
        assert detail['sourceSha256']==regular['sourceSha256']==source_hash
        assert detail['camera']==regular['camera'] and detail['rotation']==regular['rotation']
        assert regular['width']==2048 and detail['width']==4096 and detail['samples']==regular['samples']
        filename='A0302-'+name+'-360.webp'
        with Image.open(work/'tour-4k'/(filename[:-5]+'.png')) as photo:
            assert photo.size==(4096,2048)
            photo.save(hires/filename,quality=92,method=6)
        comparisons.append(dict(room=name,sourceSha256=source_hash,samples=regular['samples'],standard=dict(
            pixels=[2048,1024],bytes=(public/'tour'/filename).stat().st_size,seconds=regular['seconds'],
            sha256=digest(public/'tour'/filename)),detail=dict(pixels=[4096,2048],bytes=(hires/filename).stat().st_size,
            seconds=detail['seconds'],sha256=digest(hires/filename))))
    assert any(c['room']=='living' for c in comparisons)
    write(hires/'rooms.json',[c['room'] for c in comparisons])
    write(evidence/'a0302-progressive.json',comparisons)

    before=args.previous_plates.resolve()
    views=['living','bedroom-1','bedroom-2','kitchen','bath-1','bath-2','dollhouse']
    font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',17)
    # Show the same 39-degree window in each panorama at its final display size.
    # Vertical FOV, camera centre and orientation are identical in both rows.
    detail_sheet=Image.new('RGB',(960,330),(235,231,220))
    detail_draw=ImageDraw.Draw(detail_sheet)
    for i,path in enumerate((public/'tour/A0302-living-360.webp',hires/'A0302-living-360.webp')):
        with Image.open(path) as img:
            w,h=img.size
            crop=img.crop((round(.28*w),round(.38*h),round(.39*w),round(.52*h)))
            detail_sheet.paste(crop.resize((470,288),Image.Resampling.LANCZOS),(i*480+5,37))
            detail_draw.text((i*480+12,8),f'{w} × {h}  /  same living-room station',font=font,fill='#202921')
    detail_sheet.save(evidence/'a0302-panorama-detail.webp',quality=94,method=6)
    canvas=Image.new('RGB',(960,40+len(views)*322),(235,231,220))
    draw=ImageDraw.Draw(canvas)
    draw.text((12,10),args.previous_label,font=font,fill='#202921')
    draw.text((492,10),args.current_label,font=font,fill='#202921')
    for i,name in enumerate(views):
        for j,edition in enumerate((before,work)):
            path=(edition if name=='dollhouse' else edition/'plates')/('A0302-'+name+'.png')
            with Image.open(path) as img:
                thumb=ImageOps.contain(img.convert('RGB'),(470,288),Image.Resampling.LANCZOS)
                canvas.paste(thumb,(j*480+5+(470-thumb.width)//2,40+i*322))
        draw.text((12,331+i*322),name,font=font,fill='#202921')
    canvas.save(evidence/'a0302-premium-comparison.webp',quality=88,method=6)
    with Image.open(work/'plates/A0302-reading-chair.png') as chair:
        chair.save(evidence/'a0302-lounge-chair.webp',quality=92,method=6)
    print(json.dumps(comparisons,indent=2))

