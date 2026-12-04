# Migración única desde la web antigua (artifact) a colecciones Markdown.
import json, os, shutil, re, sys
RAW = sys.argv[1]; OUT = sys.argv[2]
A = json.load(open(f"{RAW}/A.json")); C = json.load(open(f"{RAW}/C.json"))
X = {"Mezzosoprano":"Mezzo-soprano","Barítono":"Baritone","Bajo barítono":"Bass-baritone","Director de orquesta":"Conductor","Dirección de escena":"Stage direction","Soprano / Dirección de escena":"Soprano / Stage director","Ópera":"Opera","Oratorio / Sinfónico":"Oratorio / Symphonic","Dirección de ópera":"Opera","Dirección de zarzuela":"Zarzuela"}
NOTA = {"*":"espana","**":"general-manager","***":"opera"}
def tx(v): return X.get(v) or " / ".join(X.get(w, w) for w in v.split(" / "))
def y(v): return json.dumps(v, ensure_ascii=False)
def fm(d):
    out=["---"]
    for k,v in d.items():
        if v is None: continue
        if isinstance(v,list) and v and isinstance(v[0],dict):
            out.append(f"{k}:")
            for it in v:
                first=True
                for kk,vv in it.items():
                    out.append(("  - " if first else "    ")+f"{kk}: {y(vv)}"); first=False
        else: out.append(f"{k}: {y(v)}")
    out.append("---"); return "\n".join(out)
d_art=f"{OUT}/src/content/artistas"; d_en=f"{d_art}/en"; d_as=f"{OUT}/src/assets/artistas"; d_cv=f"{OUT}/public/cv"
for d in (d_art,d_en,d_as,d_cv,f"{OUT}/src/content/criticas",f"{OUT}/src/assets/nosotros"): os.makedirs(d,exist_ok=True)
for i,a in enumerate(A):
    s=a["id"]
    shutil.copy(f"{RAW}/{a['img']}", f"{d_as}/{s}-retrato.jpg"); shutil.copy(f"{RAW}/{a['ban']}", f"{d_as}/{s}-banner.jpg")
    for k,suf in (("pdf",""),("pdf_en","-en")):
        if a.get(k): shutil.copy(f"{RAW}/pdf/{a[k]}", f"{d_cv}/{s}{suf}.pdf")
    vids = a.get("videos") or ([a["video"]] if a.get("video") else [])
    rep = [{"tipo":b["t"],"tipo_en":tx(b["t"]),"obras":b["l"]} for b in a.get("rep") or []]
    meta = {"nombre":a["n"],"lineas_nombre":a.get("nm"),"cuerda":a["g"],"rol":a["r"],"rol_en":tx(a["r"]),
            "nota":NOTA.get(a.get("k")) if a.get("k") else None,"orden":i+1,
            "retrato":f"../../assets/artistas/{s}-retrato.jpg","banner":f"../../assets/artistas/{s}-banner.jpg",
            "foco_banner":a.get("bp") or "60% 35%","videos":vids,"web":a.get("web"),"web_en":a.get("web_en"),
            "cv_es":f"/cv/{s}.pdf" if a.get("pdf") else None,"cv_en":f"/cv/{s}-en.pdf" if a.get("pdf_en") else None,
            "publicado":True}
    body = fm(meta)
    if rep:
        body = body[:-3] + "repertorio:\n" + "\n".join(
            f"  - tipo: {y(r['tipo'])}\n    tipo_en: {y(r['tipo_en'])}\n    obras:\n" + "\n".join(f"      - {y(o)}" for o in r["obras"]) for r in rep) + "\n---"
    open(f"{d_art}/{s}.md","w").write(body+"\n\n"+(a.get("bio") or "").strip()+"\n")
    open(f"{d_en}/{s}.md","w").write(fm({"nombre":a["n"]})+"\n\n"+(a.get("bio_en") or "").strip()+"\n")
def fecha(f):
    d,m,yy=f.split("."); return f"20{yy}-{m}-{d}" if len(yy)==2 else f"{yy}-{m}-{d}"
cnt={}
for i,c in enumerate(C):
    base=f"{c['a']}-{re.sub(r'[^a-z0-9]+','-',c['o'].lower()).strip('-')}"
    cnt[base]=cnt.get(base,0)+1; cid=base+(f"-{cnt[base]}" if cnt[base]>1 else "")
    meta={"artista":c["a"],"medio":c["m"],"autor":c.get("au"),"obra":c["o"],"obra_en":c.get("oe"),
          "teatro":c["v"],"teatro_en":c.get("ve"),"fecha":fecha(c["f"]),"orden":i+1,
          "destacada_home":bool(c.get("hm")),"destacada_ficha":bool(c.get("fi")),"en_pagina_criticas":c.get("pg")!=0,
          "resaltar":c.get("bv"),"cita_es":c["q"],"cita_en":c.get("qe")}
    open(f"{OUT}/src/content/criticas/{cid}.md","w").write(fm(meta)+"\n")
for n in range(9): shutil.copy(f"{RAW}/img/about/{n}.jpg", f"{OUT}/src/assets/nosotros/{'concha-alhambra' if n==0 else f'familia-{n}'}.jpg")
shutil.copy(f"{RAW}/img/logo-lg-l.png", f"{OUT}/src/assets/logo-negro.png"); shutil.copy(f"{RAW}/img/logo-lg-d.png", f"{OUT}/src/assets/logo-blanco.png")
print("ok", len(A), len(C))
