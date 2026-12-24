"use client";
import { useEffect, useRef, useState } from "react";
import { EVENT } from "../config.ts";
import { setMuted, setPaused, sfx, unlock } from "../sound.ts";
import { ANON, cap, say, type Cast, type Luc } from "./guest.ts";
import Dancer from "./Dancer.tsx";
import Loading from "./Loading.tsx";
import Meo from "./Meo.tsx";
import Phone from "./Phone.tsx";
import * as I from "./icons.tsx";
import { STARS } from "./map.ts";
import { hush, setVoiceMuted, speak, warm } from "./voice.ts";
import { COVER, DONE, IDS, ITEMS, LETTERS, WISHES, ics, mapUrl, type ItemId, type Step } from "./story.ts";
import type { Ui, World } from "./world.ts";
import css from "./chill.module.css";

const TIMES: [Luc, () => React.JSX.Element, string][] = [["ngay", I.Sun, "Ngày"], ["chieu", I.Dusk, "Chiều"], ["dem", I.Moon, "Đêm"]];
const MOVES: [string, string][] = [["W A S D", "đi"], ["Shift", "chạy"], ["Space", "nhảy"], ["Q", "lướt"], ["E", "trò chuyện"]];
// dòng mục tiêu ở đáy màn hình
const goalOf = (step: Step, got: ReadonlySet<ItemId>, stars: number) =>
  step === "meet" ? "Tới chào Phú" : step === "hunt" ? (got.size ? "Mang mũ về cho Phú" : "Đuổi theo con cáo, lấy lại mũ") : step === "back" ? "Mang mũ về cho Phú" : stars < STARS.length ? "Dạo chơi, nhặt ánh sao" : "Dạo chơi thôi";

/** media: ảnh hay video đặt sẵn ở public/invite-media.* (trang tự tìm); trống thì thiệp có Phú nhảy. */
export default function Chill({ who, media = "" }: { who: Cast; media?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), me = useRef<HTMLSpanElement>(null), phu = useRef<HTMLSpanElement>(null), bubble = useRef<HTMLDivElement>(null), friends = useRef<HTMLSpanElement[]>([]), card = useRef<HTMLDialogElement>(null), arrow = useRef<HTMLSpanElement>(null), pet = useRef<HTMLSpanElement>(null), pins = useRef<HTMLDivElement>(null);
  const world = useRef<World>(null);
  const [state, setState] = useState<"loading" | "ready" | "building" | "playing" | "failed">("loading");
  const [loaded, setLoaded] = useState(0), [clip, setClip] = useState(""), shown = useRef(false), [muted, setMute] = useState(false);
  const [veil, setVeil] = useState(true); // màn chờ còn che, tới khi khách đóng thiệp mới lộ màn bìa
  const [ui, setUi] = useState<Ui>({ film: false, caption: "", line: null, step: "meet", got: new Set(), memory: null, prompt: "", toast: null, chat: {}, card: false, luc: who.luc, stars: 0, dash: 0, fox: 0, auto: false, ride: false, view: 0, map: false });
  const [wish, setWish] = useState(0);

  // vào trang chỉ tải thiệp (font, video); game đợi khách bấm vào mới tải, cho điện thoại nhẹ
  useEffect(() => {
    const off = new AbortController();
    // tải sẵn video của thiệp; mạng quá chậm thì sau 8 giây thôi chờ, video tự tải tiếp khi phát
    const film = async () => {
      if (!media) return;
      const r = await fetch(media, { signal: AbortSignal.any([off.signal, AbortSignal.timeout(8000)]) }), all = Number(r.headers.get("content-length")), read = r.body!.getReader();
      for (let got = 0; ;) { const { done, value } = await read.read(); if (done) return; got += value.length; if (all) setLoaded(Math.min(1, got / all)); }
    };
    Promise.all([film().catch(() => {}), document.fonts.ready]).then(() => { if (off.signal.aborted) return; setClip(media); setLoaded(1); setState("ready"); });
    const hide = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", hide);
    return () => { off.abort(); document.removeEventListener("visibilitychange", hide); };
  }, [media]);
  const live = useRef(false);
  useEffect(() => { live.current = true; return () => { live.current = false; world.current?.dispose(); world.current = null; setPaused(true); }; }, []);
  const open = () => { if (card.current?.open) return; shown.current = true; card.current?.showModal(); card.current?.querySelector("h2")?.focus(); speak(`Trân trọng kính mời ${who.ai} tới dự lễ tốt nghiệp của ${EVENT.name}, lúc ${who.time}, ${EVENT.date}, tại ${EVENT.place}.`, "tell"); };
  // giọng đọc: câu mới cắt câu cũ; tắt tiếng thì im ngay
  useEffect(() => { if (ui.line) speak(ui.line.text, ui.line.who === "phu" || ui.line.who === "me" ? ui.line.who : "pal"); }, [ui.line]);
  useEffect(() => { if (ui.caption) speak(ui.caption, "tell"); }, [ui.caption]);
  useEffect(() => { if (ui.memory) speak(ui.memory.text, "phu"); }, [ui.memory]);
  useEffect(() => { if (ui.toast?.voice) speak(ui.toast.text.replace(/^Phú: /, ""), ui.toast.voice); }, [ui.toast]);
  useEffect(() => hush, []);
  useEffect(() => { if (ui.card) open(); }, [ui.card]);
  // font và video xong mới mở thiệp, để hoạt cảnh không giật; khách đã tự mở trước thì thôi
  useEffect(() => { if (state !== "ready") return; if (!shown.current) open(); else if (!card.current?.open) setVeil(false); }, [state]);

  // phụ đề lời chúc đổi mỗi 5 giây khi còn ở màn bìa
  useEffect(() => { if (state !== "ready" || veil) return; const t = setInterval(() => setWish((w) => (w + 1) % WISHES.length), 5200); return () => clearInterval(t); }, [state, veil]);
  // điện thoại: vào chơi là bật toàn màn hình và khoá ngang (trình duyệt nào không cho thì có màn nhắc xoay máy)
  const [fs, setFs] = useState(false), [canFs, setCanFs] = useState(false), [phone, setPhone] = useState(false);
  useEffect(() => { setPhone(matchMedia("(pointer: coarse)").matches); setCanFs(!!document.fullscreenEnabled); const on = () => setFs(!!document.fullscreenElement); document.addEventListener("fullscreenchange", on); return () => document.removeEventListener("fullscreenchange", on); }, []);
  const full = async (on = true, lock = true) => {
    try {
      if (!on) return await document.exitFullscreen();
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
      if (lock) await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.("landscape");
    } catch { /* iPhone không có toàn màn hình, máy tính không khoá xoay: bỏ qua */ }
  };
  // xoay ngang máy là tự toàn màn hình; trình duyệt đòi một cú chạm thì chờ cú chạm kế tiếp (trừ trong thiệp: ở đó cú chạm còn dành cho nút chia sẻ, link)
  useEffect(() => {
    const flat = () => matchMedia("(pointer: coarse)").matches && !!screen.orientation?.type.startsWith("landscape") && !document.fullscreenElement;
    let due = false;
    const turn = async () => { due = false; if (!flat()) return; await full(true, false); due = flat(); };
    const tap = (e: MouseEvent) => { if (!due || (e.target as Element).closest("dialog, a")) return; due = false; if (flat()) full(true, false); };
    screen.orientation?.addEventListener("change", turn); document.addEventListener("click", tap);
    return () => { screen.orientation?.removeEventListener("change", turn); document.removeEventListener("click", tap); };
  }, []);
  const begin = () => { unlock(); warm(); if (matchMedia("(pointer: coarse)").matches) full(); setLoaded(0); setState("building");
    // three.js, model và dựng đảo; chữ trên biển gỗ cần font tải xong
    Promise.all([import("./world.ts"), document.fonts.ready])
      .then(([w]) => w.createWorld(canvas.current!, { me: me.current!, phu: phu.current!, bubble: bubble.current!, friends: friends.current, pet: pet.current!, pins: pins.current!, arrow }, who, (u) => setUi((old) => ({ ...old, ...u })), setLoaded, () => !live.current))
      .then((w) => { if (!w) return; if (!live.current) return w.dispose(); world.current = w; w.start(); setState("playing"); })
      .catch((e) => { console.error(e); if (live.current) setState("failed"); });
  };
  const mute = () => { setMuted(!muted); setVoiceMuted(!muted); setMute(!muted); };
  const building = state === "building", playing = state === "playing", calm = playing && !ui.film;
  const times = (
    <div className={css.times} role="radiogroup" aria-label="Giờ trong ngày">
      {TIMES.map(([id, Icon, name]) => <button key={id} role="radio" aria-checked={ui.luc === id} aria-label={name} title={name} onClick={() => world.current?.setLuc(id)}><Icon /></button>)}
    </div>
  );

  return (
    <main className={css.game} data-luc={ui.luc} data-film={ui.film || undefined} data-cover={(!playing && !veil) || undefined} data-play={playing || undefined} data-map={ui.map || undefined}>
      {/* ảnh chụp đảo làm nền màn bìa, thay cho game chưa tải */}
      {!playing && <img className={css.poster} src={`/chill/cover-${who.luc}.webp`} alt="" fetchPriority="low" />}
      <canvas ref={canvas} tabIndex={-1} aria-label="Hòn đảo 3D trên biển mây: đồng hoa, cối xay gió, đầm sen, tàu hoả và Phú đang tìm đồ tốt nghiệp" />
      <div ref={pins} className={css.pins} hidden />
      {ui.map && <p className={css.maphint}>{phone ? "Kéo để xoay · chụm để thu phóng" : <>Bản đồ toàn cảnh · kéo để xoay, chụm hay cuộn để thu phóng · bấm lại nút bản đồ <span className={css.keys}>(<kbd>M</kbd>, <kbd>Esc</kbd>) </span>để quay về</>}</p>}
      <div className={css.tags} hidden={!playing}>
        <span ref={me} className={css.name}><b>{who.friends[0].name}</b></span>
        <span ref={phu} className={css.name}><b>{EVENT.name}{ui.step === "meet" && !ui.line && <i className={css.mark}>!</i>}{ui.step === "back" && !ui.line && <i className={css.mark}>?</i>}</b></span>
        {who.friends.slice(1).map((f, i) => <span key={i} ref={(el) => { if (el) friends.current[i] = el; }} className={css.name}><b>{ui.chat[i] && <em>{ui.chat[i]}</em>}{f.name}</b></span>)}
        <span ref={pet} className={css.pet} hidden />
        <div ref={bubble} className={css.say} aria-live="polite">
          {ui.line && <button key={ui.line.text} onClick={() => world.current?.next()}>{ui.line.text}<small>E ▸</small></button>}
        </div>
      </div>

      {ui.film && <button className={css.film} onClick={() => world.current?.skip()} aria-label="Bỏ qua hoạt cảnh"><span key={ui.caption}>{ui.caption}</span>{ui.caption && <small>Chạm để bỏ qua</small>}</button>}

      <Loading hello={say(who, "{Ai} ơi, chờ Mỡ một xíu nha!")} what={building || playing ? "Mỡ đang dựng đảo" : "Mỡ đang gói thiệp"} k={loaded} done={!veil && !building} skip={veil ? open : undefined} />
      {!playing && !veil && (
        <div className={css.cover}>
          <p className={css.studio}><I.Utt /><span>UTT · Lễ tốt nghiệp {EVENT.graduate}</span></p>
          <p className={css.call}>{say(who, COVER.call)}</p>
          <h1><span>{COVER.title[0]}</span> <span>{COVER.title[1]}</span></h1>
          <p>{say(who, COVER.plea)}</p>
          <p className={css.sub} key={wish} aria-live="polite">{say(who, WISHES[wish])}</p>
          {state === "failed" ? <p role="alert">Trình duyệt này không mở được cảnh 3D (cần WebGL 2).</p> : <button onClick={begin}>{COVER.enter}</button>}
          <button className={css.skip} onClick={open}>Xem lại thiệp</button>
          <a className={css.credit} href="/chill/CREDITS.txt" target="_blank">Nguồn model 3D</a>
        </div>
      )}

      {calm && phone && <Phone ui={ui} world={world} goal={goalOf(ui.step, ui.got, ui.stars)} arrow={arrow} times={times} muted={muted} mute={mute} fs={fs} full={canFs ? () => full(!fs) : undefined} letter={open} />}
      {calm && !phone && (
        <>
          {(ui.step === "hunt" || ui.step === "back") && (
            <ul className={css.quest} aria-label="Đồ cần tìm">
              {IDS.map((id) => <li key={id} data-got={ui.got.has(id) || undefined}><i><I.Cap /></i><span><b>{ITEMS[id].name}</b>{ui.got.has(id) ? "Tìm thấy rồi" : id === "mu" && ui.fox ? `Cáo chạy ${ui.fox} lần rồi · lướt để vồ!` : ITEMS[id].where}</span></li>)}
              {ui.step === "back" && <li className={css.go}><span><b>Mang mũ về cho Phú!</b></span></li>}
            </ul>
          )}
          <div className={css.bar}>
            {times}
            <button onClick={() => world.current?.map()} aria-pressed={ui.map} aria-label={ui.map ? "Thoát bản đồ (M)" : "Bản đồ toàn cảnh (M)"} title={ui.map ? "Thoát bản đồ (M hoặc Esc)" : "Bản đồ toàn cảnh (M)"}><I.Map /></button>
            <button onClick={open} aria-label="Xem thiệp mời" title="Xem thiệp mời"><I.Letter /></button>
            {canFs && <button onClick={() => full(!fs)} aria-pressed={fs} aria-label={fs ? "Thoát toàn màn hình" : "Toàn màn hình"} title={fs ? "Thoát toàn màn hình" : "Toàn màn hình"}><I.Full /></button>}
            <button onClick={mute} aria-label={muted ? "Bật tiếng" : "Tắt tiếng"} title={muted ? "Bật tiếng" : "Tắt tiếng"}>{muted ? <I.Mute /> : <I.Sound />}</button>
          </div>
          {ui.toast && <div className={css.toast} role="status" key={ui.toast.text}>{ui.toast.text}{ui.toast.look && <button onClick={() => world.current?.look()}>Ngắm <small>F</small></button>}</div>}
          <div className={css.foot}>
            {ui.memory && <figure key={ui.memory.id} className={css.memory}><i><I.Cap /></i><figcaption><b>{ITEMS[ui.memory.id].name}</b>{ui.memory.text}</figcaption></figure>}
            <p className={css.goal}><span ref={arrow} className={css.arrow} hidden><i><I.Arrow /></i><small /></span><b>{goalOf(ui.step, ui.got, ui.stars)}</b><span className={css.stars} title="Ánh sao đã nhặt"><I.Star /> {ui.stars}/{STARS.length}</span>{ui.step !== "free" && <button className={css.auto} aria-pressed={ui.auto} onClick={() => world.current?.auto()} title="Tự làm hết nhiệm vụ; bấm lại hoặc tự đi để chơi tay">{ui.auto ? "Đang auto" : "Auto"}</button>}</p>
            {ui.ride && (
              <div className={css.ride} role="group" aria-label="Điều khiển tàu">
                <button onClick={() => world.current?.boost()}>Tăng tốc <kbd>Shift</kbd></button>
                <button onClick={() => world.current?.toot()}>Kéo còi <kbd>Space</kbd></button>
                <button onClick={() => world.current?.turnView()}>Góc nhìn {ui.view + 1}/3 <kbd>V</kbd></button>
              </div>
            )}
            <div className={css.pad}>
              {ui.prompt && (!ui.line || ui.prompt === "Đứng dậy" || ui.prompt === "Xuống tàu") && <button className={css.act} onClick={() => world.current?.act()}><kbd>E</kbd>{ui.prompt}</button>}
            </div>
            <p className={css.hint}>{MOVES.map(([k, v]) => <span key={k}><kbd>{k}</kbd> {v}</span>)}<b>Chạm để đi · Kéo để xoay, ngắm trời</b></p>
          </div>
        </>
      )}

      <div className={css.rotate} role="alert"><i aria-hidden /><b>Xoay ngang điện thoại để chơi nhé</b>{canFs && <button onClick={() => full()}>Toàn màn hình và xoay ngang</button>}</div>
      <dialog ref={card} className={css.card} aria-labelledby="moi" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} onClose={() => { hush(); if (state !== "loading") setVeil(false); setUi((u) => ({ ...u, card: false })); }}>
        <Invite who={who} media={media} clip={clip} busy={state === "loading"} close={() => card.current?.close()} />
      </dialog>
    </main>
  );
}

function Invite({ who, media, clip, busy, close }: { who: Cast; media: string; clip: string; busy: boolean; close: () => void }) {
  const named = who.friends[0].name !== ANON, group = who.friends.length >= 4, key = `chill-rsvp:${who.friends.map((f) => f.name).join(",")}`;
  const [letter, wish] = LETTERS[who.role][who.loi];
  const [note, setNote] = useState(""), [done, setDone] = useState(false), [burst, setBurst] = useState(0), noteEl = useRef<HTMLParagraphElement>(null);
  // lời đáp hiện ra dưới các nút: thiệp thấp thì tự cuộn tới cho khách thấy
  useEffect(() => { if (burst || note) noteEl.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [burst, note]);
  useEffect(() => { try { setDone(localStorage.getItem(key) === "1"); } catch { /* trình duyệt chặn bộ nhớ: coi như chưa xác nhận */ } }, [key]);
  const hi = `${cap(who.me)} sẽ tới dự lễ tốt nghiệp của ${EVENT.name} lúc ${who.time}, ${EVENT.date} nhé! 🎓`, text = named ? `${hi} (${who.friends.map((f) => f.name).join(", ")})` : hi;
  // xác nhận: giấy màu bung ra, dấu mộc đóng xuống, chuông nhỏ, lời cảm ơn theo tên; nhớ lại cho lần sau mở thiệp
  const confirm = () => { unlock(); setDone(true); setBurst((b) => b + 1); sfx.chime(); setTimeout(() => sfx.shimmer(), 380); try { localStorage.setItem(key, "1"); } catch { /* không lưu được cũng không sao */ } };
  // chưa có link đăng ký thì soạn sẵn tin nhắn để khách tự gửi cho Phú
  const coming = async () => {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ text }); setNote("Cảm ơn nhiều nha, hẹn gặp ở lễ!"); confirm(); } catch { /* khách đóng bảng chia sẻ */ } return; }
    try { await navigator.clipboard.writeText(text); setNote("Đã chép lời nhắn. Dán gửi cho Phú là xong!"); } catch { setNote(`Nhắn Phú giúp nha: “${text}”`); }
    confirm();
  };
  const save = () => {
    const a = document.createElement("a"), url = URL.createObjectURL(new Blob([ics(who.time)], { type: "text/calendar" }));
    a.href = url; a.download = "le-tot-nghiep-phu.ics"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNote("Đã tải lịch, mở file để lưu.");
  };
  const [, day, date] = EVENT.date.match(/(.+), (.+)/)!, [d, m, y] = date.split("/");
  const uni = EVENT.school.match(/\((.+)\)/)?.[1] ?? EVENT.school;
  const yes = <><I.Check />{done ? "Đã xác nhận · gửi lại" : `${cap(who.me)} sẽ tới`}</>;
  return (
    <div className={css.scroll}>
      <div className={css.rods} aria-hidden><i className={css.rod} data-side="a" /><i className={css.rod} data-side="b" /></div>
      <div className={css.paper}>
        {(["tl", "tr", "bl", "br"] as const).map((c) => <I.Corner key={c} className={css.corner} data-c={c} />)}
        <button className={css.close} onClick={close} aria-label="Đóng thiệp"><I.Close /></button>
        <div className={css.sheet}>
        <article className={css.invite}>
          <div className={css.head} data-cat={named || undefined}>
          <div className={css.seal} aria-hidden><I.Cap /></div>
          <p className={css.to}>Trân trọng kính mời</p>
          <h2 id="moi" tabIndex={-1} aria-label={named ? cap(who.ai) : undefined} data-long={who.ai.length > 22 || undefined}>{named ? <Meo who={who} name={cap(who.ai)} busy={busy} /> : ANON}</h2>
          <p className={css.lead}>tới dự lễ tốt{"\u00a0"}nghiệp của <b>{EVENT.name}</b></p>
          <p className={css.major}><I.Utt className={css.logo} /><span className={css.wide}>Ngành {EVENT.major}<br />{EVENT.school.replace(/Giao thông.*/, (s) => s.replaceAll(" ", "\u00a0"))}</span><span className={css.slim}>{EVENT.major} · {uni}</span></p>
          <p className={`${css.letter} ${css.wide}`}>{say(who, letter)}</p>
          {/* điện thoại màn dọc: cùng câu đó nhưng không đóng khung */}
          <p className={`${css.wish} ${css.slim}`}>{say(who, letter)}</p>
          </div>
          <div className={css.info}>
          <div className={css.rule} aria-hidden><span /></div>
          <div className={css.when}>
            <span><small>{day}</small><b>{who.time}</b></span>
            <strong><small>Ngày</small>{d}</strong>
            <span><small>Tháng {m}</small><b>{y}</b></span>
          </div>
          <p className={css.where}><I.Pin /><span><b>{EVENT.place}</b>{EVENT.campus}</span></p>
          <div className={css.does}>
            {EVENT.rsvp ? <a className={css.yes} data-done={done || undefined} href={EVENT.rsvp} target="_blank" rel="noreferrer" onClick={confirm}>{yes}</a> : <button className={css.yes} data-done={done || undefined} onClick={coming}>{yes}</button>}
            <a href={mapUrl} target="_blank" rel="noreferrer"><I.Pin />Chỉ đường</a>
            <button onClick={save}><I.Calendar />Lưu vào lịch</button>
          </div>
          <p ref={noteEl} className={css.note} role="status">{done ? say(who, group ? DONE.group : DONE.one) : note}{done && note ? <small>{note}</small> : null}</p>
          <p className={css.sign}>{say(who, wish)}</p>
          </div>
        </article>
        <aside className={css.stage} aria-label="Khung ảnh">
          {/\.(mp4|webm)$/.test(media) ? <video src={clip || undefined} autoPlay muted loop playsInline /> : media ? <img src={clip || undefined} alt={`Ảnh của ${EVENT.name}`} /> : <Dancer />}
          {done && <div key={burst} className={css.stamp} aria-hidden><b>Đã xác nhận</b><small>{d}.{m}.{y}</small></div>}
        </aside>
        </div>
        {burst > 0 && <div key={burst} className={css.confetti} aria-hidden>{Array.from({ length: 44 }, (_, i) => <i key={i} style={{ "--x": `${Math.cos(i * 2.4) * (120 + (i * 37) % 260)}px`, "--y": `${-120 - (i * 53) % 300}px`, "--r": `${(i * 97) % 720 - 360}deg`, "--d": `${(i % 7) * 0.04}s`, "--c": ["#f69322", "#ffd65a", "#ff8fa8", "#7cc6d8", "#8fd06a", "#b98aff"][i % 6] } as React.CSSProperties} />)}</div>}
      </div>
    </div>
  );
}
