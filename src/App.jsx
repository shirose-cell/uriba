import { useState } from "react";

const CATEGORY_TABS = ["レディース", "メンズ", "靴"];

const CONDITION_OPTIONS = ["新品・未使用", "未使用に近い", "目立った傷や汚れなし", "やや傷や汚れあり", "傷や汚れあり"];

const SIZE_OPTIONS = {
  "レディース": ["FREE", "XS", "S", "M", "L", "XL", "XXL", "その他"],
  "メンズ": ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "その他"],
  "靴": ["22.0", "22.5", "23.0", "23.5", "24.0", "24.5", "25.0", "25.5", "26.0", "26.5", "27.0", "27.5", "28.0", "28.5", "29.0", "30.0", "その他"],
};

const SHIPPING_OPTIONS = ["らくらくメルカリ便", "ゆうゆうメルカリ便", "普通郵便", "おまかせ"];
const DAYS_OPTIONS = ["1〜2日", "2〜3日", "4〜7日", "1週間以上"];

function enhanceImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const size = 1080;
        const canvas = document.createElement("canvas");
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);
        const pad = 24, maxDim = size - pad * 2;
        const scale = Math.min(maxDim / img.width, maxDim / img.height);
        const w = img.width * scale, h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        const imageData = ctx.getImageData(0, 0, size, size);
        const d = imageData.data;
        let rMin=255,rMax=0,gMin=255,gMax=0,bMin=255,bMax=0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i+3] < 10) continue;
          rMin=Math.min(rMin,d[i]); rMax=Math.max(rMax,d[i]);
          gMin=Math.min(gMin,d[i+1]); gMax=Math.max(gMax,d[i+1]);
          bMin=Math.min(bMin,d[i+2]); bMax=Math.max(bMax,d[i+2]);
        }
        const rR=Math.max(rMax-rMin,1),gR=Math.max(gMax-gMin,1),bR=Math.max(bMax-bMin,1);
        for (let i = 0; i < d.length; i += 4) {
          let r=d[i],g=d[i+1],b=d[i+2];
          r=((r-rMin)/rR)*255; g=((g-gMin)/gR)*255; b=((b-bMin)/bR)*255;
          r+=10; g+=10; b+=10;
          const cf=1.1;
          r=cf*(r-128)+128; g=cf*(g-128)+128; b=cf*(b-128)+128;
          const avg=(r+g+b)/3,maxC=Math.max(r,g,b);
          const sat=maxC===0?0:(maxC-Math.min(r,g,b))/maxC;
          const vb=(1-sat)*0.15;
          r+=(r-avg)*vb; g+=(g-avg)*vb; b+=(b-avg)*vb;
          d[i]=Math.max(0,Math.min(255,Math.round(r)));
          d[i+1]=Math.max(0,Math.min(255,Math.round(g)));
          d[i+2]=Math.max(0,Math.min(255,Math.round(b)));
        }
        ctx.putImageData(imageData, 0, 0);
        const bc = document.createElement("canvas");
        bc.width = size; bc.height = size;
        const bCtx = bc.getContext("2d");
        bCtx.filter = "blur(1px)";
        bCtx.drawImage(canvas, 0, 0);
        const bd = bCtx.getImageData(0, 0, size, size).data;
        const sd = ctx.getImageData(0, 0, size, size);
        const s = sd.data;
        for (let i = 0; i < s.length; i += 4) {
          s[i]=Math.max(0,Math.min(255,s[i]+(s[i]-bd[i])*0.45));
          s[i+1]=Math.max(0,Math.min(255,s[i+1]+(s[i+1]-bd[i+1])*0.45));
          s[i+2]=Math.max(0,Math.min(255,s[i+2]+(s[i+2]-bd[i+2])*0.45));
        }
        ctx.putImageData(sd, 0, 0);
        const out = canvas.toDataURL("image/jpeg", 0.95);
        resolve({ url: out, base64: out.split(",")[1] });
      };
      img.onerror = () => resolve(null);
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [tab, setTab] = useState("レディース");
  const [originalUrl, setOriginalUrl] = useState(null);
  const [enhancedUrl, setEnhancedUrl] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [enhancing, setEnhancing] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [condition, setCondition] = useState("未使用に近い");
  const [size, setSize] = useState("M");
  const [shipping, setShipping] = useState("らくらくメルカリ便");
  const [days, setDays] = useState("2〜3日");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState({});

  const handleTabChange = (t) => {
    setTab(t);
    setSize(SIZE_OPTIONS[t][t === "靴" ? 4 : t === "メンズ" ? 2 : 3]);
    setResult(null);
  };

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => setOriginalUrl(e.target.result);
    reader.readAsDataURL(file);
    setEnhancedUrl(null); setImageBase64(null); setResult(null); setShowOriginal(false);
    setEnhancing(true);
    const res = await enhanceImage(file);
    if (res) { setEnhancedUrl(res.url); setImageBase64(res.base64); }
    setEnhancing(false);
  };

  const onInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  };

  const generate = async () => {
    if (!imageBase64) return;
    setLoading(true); setResult(null);
    try {
      const categoryHint = tab === "靴" ? "靴・シューズ" : tab === "メンズ" ? "メンズファッション" : "レディースファッション";
      const sizeLabel = tab === "靴" ? `${size}cm` : size;
      const prompt = `この商品画像を見て、メルカリへの出品情報をJSON形式で生成してください。
カテゴリ種別: ${categoryHint}
条件: 状態=${condition} サイズ=${sizeLabel} 発送=${shipping} 発送目安=${days}
JSONのみ返してください:
{"title":"タイトル40文字以内","brand":"ブランド名","category":"メルカリカテゴリ","color":"カラー","price":"数字のみ","price_reason":"価格根拠1行","description":"説明文200文字","tags":["タグ1","タグ2","タグ3","タグ4","タグ5"]}`;

      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 1000,
          messages: [{ role: "user", content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imageBase64 } },
            { type: "text", text: prompt }
          ]}]
        })
      });
      const data = await res.json();
      const text = data.content?.[0]?.text || "";
      setResult(JSON.parse(text.replace(/```json|```/g,"").trim()));
    } catch { setResult({ error: "生成に失敗しました。もう一度試してね！" }); }
    setLoading(false);
  };

  const copy = (key, text) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied(p=>({...p,[key]:true}));
    setTimeout(()=>setCopied(p=>({...p,[key]:false})),2000);
  };

  const copyAll = () => {
    if (!result) return;
    const sizeLabel = tab === "靴" ? `${size}cm` : size;
    copy("all", `【タイトル】\n${result.title}\n\n【カテゴリ】\n${result.category}\n\n【ブランド】\n${result.brand}\n\n【サイズ】\n${sizeLabel}\n\n【カラー】\n${result.color}\n\n【状態】\n${condition}\n\n【価格】\n¥${Number(result.price).toLocaleString()}\n\n【発送】\n${shipping} / ${days}で発送\n\n【商品説明】\n${result.description}`);
  };

  const displayUrl = showOriginal ? originalUrl : (enhancedUrl || originalUrl);
  const sizeOpts = SIZE_OPTIONS[tab];

  return (
    <div style={{minHeight:"100vh",background:"#0f0f0f",fontFamily:"'Hiragino Kaku Gothic ProN',sans-serif",color:"#f0ece4"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap');
        *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
        .chip{padding:9px 16px;border-radius:100px;border:1.5px solid #222;background:transparent;color:#555;cursor:pointer;font-size:13px;white-space:nowrap;touch-action:manipulation}
        .chip.on{border-color:#e8734a;background:rgba(232,115,74,0.1);color:#e8734a}
        .tab{padding:9px 20px;border-radius:100px;border:none;background:transparent;color:#444;cursor:pointer;font-size:14px;font-weight:600;touch-action:manipulation;transition:all 0.15s}
        .tab.on{background:#1e1e1e;color:#f0ece4;border:1px solid #333}
        .fr{background:#141414;border-radius:12px;padding:14px 16px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border:1px solid #1c1c1c}
        .cb{background:#1a1a1a;border:1px solid #252525;color:#666;padding:6px 13px;border-radius:8px;cursor:pointer;font-size:12px;flex-shrink:0;touch-action:manipulation}
        .cb.ok{border-color:#4caf50;color:#4caf50}
        .gbtn{width:100%;padding:17px;border-radius:14px;border:none;background:linear-gradient(135deg,#e8734a,#c84b2f);color:#fff;font-size:16px;font-weight:700;cursor:pointer;letter-spacing:0.05em;touch-action:manipulation}
        .gbtn:disabled{background:#1e1e1e;color:#3a3a3a}
        .pb{background:linear-gradient(135deg,#e8734a,#c84b2f);border-radius:14px;padding:18px 20px;margin-bottom:8px}
        .tag{display:inline-block;padding:4px 11px;border-radius:100px;background:#1a1a1a;border:1px solid #242424;font-size:12px;color:#555;margin:3px}
        .cab{width:100%;padding:14px;border-radius:12px;border:1.5px solid #e8734a;background:transparent;color:#e8734a;font-size:15px;font-weight:700;cursor:pointer;margin-top:8px;touch-action:manipulation}
        .cab.ok{border-color:#4caf50;color:#4caf50}
        .tbtn{padding:6px 13px;border-radius:8px;border:1px solid #252525;background:transparent;color:#666;font-size:11px;cursor:pointer;touch-action:manipulation}
        .tbtn.on{border-color:#e8734a;color:#e8734a;background:rgba(232,115,74,0.08)}
        .sp{width:26px;height:26px;border:2.5px solid #1e1e1e;border-top-color:#e8734a;border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto}
        .msp{width:13px;height:13px;border:2px solid rgba(255,255,255,0.3);border-top-color:#fff;border-radius:50%;animation:spin 0.8s linear infinite;display:inline-block}
        @keyframes spin{to{transform:rotate(360deg)}}
        .fi{animation:fi 0.4s ease}
        @keyframes fi{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        .upload-wrap{position:relative;border:1.5px dashed #2a2a2a;border-radius:16px;overflow:hidden;min-height:180px;display:flex;align-items:center;justify-content:center}
        .upload-wrap input[type=file]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;z-index:10;font-size:16px}
      `}</style>

      <div style={{padding:"28px 20px 0",maxWidth:480,margin:"0 auto"}}>
        <div style={{display:"flex",alignItems:"baseline",gap:8,marginBottom:4}}>
          <span style={{fontFamily:"'Playfair Display',serif",fontSize:26,fontWeight:700}}>uriba</span>
          <span style={{fontSize:12,color:"#3a3a3a",letterSpacing:"0.15em"}}>FOR MERCARI</span>
        </div>
        <p style={{fontSize:13,color:"#3a3a3a",margin:"0 0 16px"}}>撮ってアップするだけ。加工＋出品情報を自動生成。</p>

        {/* Category tabs */}
        <div style={{display:"flex",gap:4,background:"#0a0a0a",borderRadius:100,padding:4,marginBottom:4,border:"1px solid #1a1a1a"}}>
          {CATEGORY_TABS.map(t => (
            <button key={t} className={`tab${tab===t?" on":""}`} onClick={()=>handleTabChange(t)} style={{flex:1,textAlign:"center"}}>
              {t === "レディース" ? "👗 レディース" : t === "メンズ" ? "👔 メンズ" : "👟 靴"}
            </button>
          ))}
        </div>
      </div>

      <div style={{maxWidth:480,margin:"0 auto",padding:"16px 20px 48px"}}>

        <div className="upload-wrap" style={{marginBottom:10}}>
          <input type="file" accept="image/*" onChange={onInputChange} />
          {displayUrl ? (
            <div style={{width:"100%",pointerEvents:"none"}}>
              <img src={displayUrl} alt="" style={{width:"100%",display:"block",borderRadius:14}}/>
              {enhancing && (
                <div style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.6)",borderRadius:14,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:10}}>
                  <div className="sp"/><div style={{fontSize:13,color:"#888"}}>加工中…</div>
                </div>
              )}
              {!enhancing && <div style={{position:"absolute",bottom:10,right:10,background:"rgba(0,0,0,0.75)",borderRadius:7,padding:"4px 11px",fontSize:12,color:"#888"}}>タップで変更</div>}
            </div>
          ) : (
            <div style={{padding:"40px 20px",textAlign:"center",pointerEvents:"none"}}>
              <div style={{fontSize:36,marginBottom:10}}>📸</div>
              <div style={{fontSize:15,color:"#444",marginBottom:6}}>写真をアップ</div>
              <div style={{display:"inline-block",padding:"10px 24px",borderRadius:100,background:"#1e1e1e",border:"1px solid #333",fontSize:13,color:"#888"}}>カメラ / ライブラリから選択</div>
            </div>
          )}
        </div>

        {enhancedUrl && !enhancing && (
          <div className="fi" style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20,padding:"9px 14px",background:"#141414",borderRadius:10,border:"1px solid #1c1c1c"}}>
            <span style={{background:"rgba(232,115,74,0.1)",border:"1px solid rgba(232,115,74,0.25)",color:"#e8734a",borderRadius:100,padding:"3px 10px",fontSize:11}}>✦ 自動加工済み</span>
            <div style={{display:"flex",gap:5}}>
              <button className={`tbtn${showOriginal?"":" on"}`} onClick={()=>setShowOriginal(false)}>加工後</button>
              <button className={`tbtn${showOriginal?" on":""}`} onClick={()=>setShowOriginal(true)}>元画像</button>
              <button className="tbtn" onClick={()=>{const a=document.createElement("a");a.href=enhancedUrl;a.download="mercari.jpg";a.click()}}>↓DL</button>
            </div>
          </div>
        )}

        {/* Condition */}
        <div style={{marginBottom:16}}>
          <div style={{fontSize:11,color:"#333",marginBottom:8,letterSpacing:"0.12em"}}>CONDITION</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {CONDITION_OPTIONS.map(o=><button key={o} className={`chip${condition===o?" on":""}`} onClick={()=>setCondition(o)}>{o}</button>)}
          </div>
        </div>

        {/* Size */}
        <div style={{marginBottom:16}}>
          <div style={{fontSize:11,color:"#333",marginBottom:8,letterSpacing:"0.12em"}}>
            {tab === "靴" ? "SIZE (cm)" : "SIZE"}
          </div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {sizeOpts.map(o=><button key={o} className={`chip${size===o?" on":""}`} onClick={()=>setSize(o)}>{o}{tab==="靴"&&o!=="その他"?"":""}</button>)}
          </div>
        </div>

        {/* Shipping */}
        <div style={{marginBottom:16}}>
          <div style={{fontSize:11,color:"#333",marginBottom:8,letterSpacing:"0.12em"}}>SHIPPING</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {SHIPPING_OPTIONS.map(o=><button key={o} className={`chip${shipping===o?" on":""}`} onClick={()=>setShipping(o)}>{o}</button>)}
          </div>
        </div>

        {/* Days */}
        <div style={{marginBottom:24}}>
          <div style={{fontSize:11,color:"#333",marginBottom:8,letterSpacing:"0.12em"}}>DAYS TO SHIP</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {DAYS_OPTIONS.map(o=><button key={o} className={`chip${days===o?" on":""}`} onClick={()=>setDays(o)}>{o}</button>)}
          </div>
        </div>

        <button className="gbtn" onClick={generate} disabled={!imageBase64||loading||enhancing}>
          {loading ? <span style={{display:"flex",alignItems:"center",justifyContent:"center",gap:9}}><span className="msp"/>AI が分析中...</span> : "✦ 出品情報を生成する"}
        </button>

        {result&&!result.error&&(
          <div className="fi" style={{marginTop:28}}>
            <div style={{fontSize:11,color:"#333",letterSpacing:"0.15em",marginBottom:14}}>LISTING INFO</div>
            <div className="pb">
              <div style={{fontSize:11,color:"rgba(255,255,255,0.5)",marginBottom:4}}>推奨価格</div>
              <div style={{fontSize:34,fontWeight:700,fontFamily:"'Playfair Display',serif"}}>¥{Number(result.price).toLocaleString()}</div>
              <div style={{fontSize:12,color:"rgba(255,255,255,0.55)",marginTop:4}}>{result.price_reason}</div>
            </div>
            {[{k:"title",l:"タイトル",v:result.title},{k:"category",l:"カテゴリ",v:result.category},{k:"brand",l:"ブランド",v:result.brand},{k:"color",l:"カラー",v:result.color}].map(({k,l,v})=>(
              <div key={k} className="fr">
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:11,color:"#3a3a3a",marginBottom:3}}>{l}</div>
                  <div style={{fontSize:14,color:"#ccc",lineHeight:1.5}}>{v}</div>
                </div>
                <button className={`cb${copied[k]?" ok":""}`} onClick={()=>copy(k,v)}>{copied[k]?"✓":"コピー"}</button>
              </div>
            ))}
            <div className="fr" style={{flexDirection:"column",gap:10}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{fontSize:11,color:"#3a3a3a"}}>商品説明</div>
                <button className={`cb${copied.desc?" ok":""}`} onClick={()=>copy("desc",result.description)}>{copied.desc?"✓":"コピー"}</button>
              </div>
              <div style={{fontSize:13,color:"#aaa",lineHeight:1.85,whiteSpace:"pre-wrap"}}>{result.description}</div>
            </div>
            <div className="fr" style={{flexDirection:"column",gap:8}}>
              <div style={{fontSize:11,color:"#3a3a3a"}}>検索タグ</div>
              <div>{result.tags?.map(t=><span key={t} className="tag">#{t}</span>)}</div>
            </div>
            <button className={`cab${copied.all?" ok":""}`} onClick={copyAll}>{copied.all?"✓ コピーしました！":"📋 全項目をまとめてコピー"}</button>
          </div>
        )}
        {result?.error&&<div style={{marginTop:20,padding:16,background:"#180f0f",borderRadius:12,color:"#e87474",fontSize:14}}>{result.error}</div>}
      </div>
    </div>
  );
}
