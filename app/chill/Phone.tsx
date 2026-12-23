// Giao diện khi chơi trên điện thoại, kiểu game MOBA: cần điều khiển bên trái, cụm nút bên phải,
// thông báo nhỏ góc trên trái tự tắt, mọi thứ còn lại nằm sau một nút cài đặt.
import { useRef, useState, type PointerEvent, type ReactNode, type RefObject } from "react";
import * as I from "./icons.tsx";
import { STARS } from "./map.ts";
import { IDS, ITEMS } from "./story.ts";
import type { Ui, World } from "./world.ts";
import css from "./chill.module.css";

// Đang giữ cần mà bấm nút bằng ngón thứ hai thì trình duyệt không phát click: phải bắt pointerdown. Click không kèm ngón tay là từ trình đọc màn hình.
const press = (go: () => void) => ({ onPointerDown: go, onClick: (e: { detail: number }) => { if (e.detail === 0) go(); } });

/** Cần điều khiển nổi: chạm đâu trong vùng trái dưới thì đế nhảy tới đó; đẩy hết cỡ là chạy. */
function Stick({ world }: { world: RefObject<World | null> }) {
  const base = useRef<HTMLElement>(null), knob = useRef<HTMLElement>(null), from = useRef<{ id: number; x: number; y: number } | null>(null);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (from.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const b = base.current!.getBoundingClientRect();
    from.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    base.current!.style.translate = `${e.clientX - b.left - b.width / 2}px ${e.clientY - b.top - b.height / 2}px`;
    e.currentTarget.dataset.on = "";
    world.current?.stick(0, 0, true);
  };
  const move = (e: PointerEvent) => {
    const f = from.current;
    if (f?.id !== e.pointerId) return;
    const R = base.current!.offsetWidth * 0.4, dx = e.clientX - f.x, dy = e.clientY - f.y, k = 1 / Math.max(R, Math.hypot(dx, dy)), x = dx * k, y = dy * k;
    knob.current!.style.translate = `${x * R}px ${y * R}px`;
    world.current?.stick(x, -y);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (from.current?.id !== e.pointerId) return;
    from.current = null; delete e.currentTarget.dataset.on;
    base.current!.style.translate = knob.current!.style.translate = "";
    world.current?.stick(0, 0);
  };
  return <div className={css.stick} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} aria-hidden><i ref={base}><i ref={knob} /></i></div>;
}

export default function Phone({ ui, world, goal, arrow, times, muted, mute, fs, full, letter }: {
  ui: Ui; world: RefObject<World | null>; goal: string; arrow: RefObject<HTMLSpanElement | null>; times: ReactNode; muted: boolean; mute: () => void; fs: boolean; full?: () => void; letter: () => void;
}) {
  const [menu, setMenu] = useState(false), w = () => world.current, shut = (go?: () => void) => () => { setMenu(false); go?.(); };
  const talk = ui.line && ui.prompt !== "Đứng dậy" && ui.prompt !== "Xuống tàu", label = talk ? "Tiếp" : ui.prompt;
  if (ui.map) return <button className={css.gear} onClick={() => w()?.map()} aria-label="Thoát bản đồ"><I.Close /></button>;
  return (
    <>
      <div className={css.feed} role="status">
        <p key={goal}><span ref={arrow} className={css.arrow} hidden><i><I.Arrow /></i><small /></span><b>{goal}</b></p>
        {ui.step === "hunt" && IDS.map((id) => <p key={`${id}${ui.fox}`}><I.Cap />{ui.fox ? `Cáo chạy ${ui.fox} lần rồi · lướt để vồ!` : ITEMS[id].where}</p>)}
        {ui.stars > 0 && <p key={ui.stars}><I.Star />{ui.stars}/{STARS.length} ánh sao</p>}
        {ui.memory && <p key={ui.memory.id} data-long><I.Cap /><span>{ui.memory.text}</span></p>}
        {ui.toast && <p key={ui.toast.text}><span>{ui.toast.text}</span>{ui.toast.look && <button {...press(() => w()?.look())}>Ngắm</button>}</p>}
      </div>

      {menu && <button className={css.shade} onClick={shut()} aria-label="Đóng cài đặt" />}
      <button className={css.gear} onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Cài đặt">{menu ? <I.Close /> : <I.Gear />}</button>
      {menu && (
        <div className={css.menu} role="group" aria-label="Cài đặt">
          <p><b>{goal}</b><span><I.Star /> {ui.stars}/{STARS.length}</span></p>
          {times}
          <div>
            <button onClick={shut(() => w()?.map())}><I.Map />Bản đồ</button>
            <button onClick={shut(letter)}><I.Letter />Thiệp mời</button>
            <button onClick={mute}>{muted ? <I.Mute /> : <I.Sound />}{muted ? "Bật tiếng" : "Tắt tiếng"}</button>
            {full && <button onClick={shut(full)}><I.Full />{fs ? "Thu nhỏ" : "Toàn màn hình"}</button>}
            {ui.step !== "free" && <button onClick={shut(() => w()?.auto())} aria-pressed={ui.auto}><I.Arrow />{ui.auto ? "Tắt auto" : "Tự chơi"}</button>}
          </div>
        </div>
      )}

      {!ui.ride && !menu && <Stick world={world} />}
      <div className={css.moba} hidden={menu}>
        <button className={css.main} data-idle={!label || undefined} disabled={!label} {...press(() => w()?.act())} aria-label={label || "Tương tác"}>{label || <I.Hand />}</button>
        {ui.ride ? (
          <>
            <button {...press(() => w()?.boost())}>Tăng tốc</button>
            <button {...press(() => w()?.toot())}>Kéo còi</button>
            <button {...press(() => w()?.turnView())}>Góc nhìn</button>
          </>
        ) : (
          <>
            <button {...press(() => w()?.jump())} aria-label="Nhảy"><I.Jump /></button>
            <button key={ui.dash} className={css.dash} data-wait={ui.dash || undefined} {...press(() => w()?.dash())} aria-label="Lướt"><I.Dash /></button>
          </>
        )}
      </div>
    </>
  );
}
