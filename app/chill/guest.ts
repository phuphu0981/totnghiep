// Đọc khách từ đường link: tên, cách xưng hô, hình dáng. Thuần chữ và số để test được bằng node.
//   ?to=Lan            một khách. ?to=Lan,Minh: Lan là người chơi, Minh là bạn đi cùng (tối đa 7 tên)
//   không có to        khách là "Người giấu tên" (ANON). Có tên thì mèo Mỡ vác bảng tên ra đập thay (Meo.tsx)
//   &goi=chị&xung=em   Phú gọi khách là "chị", tự xưng "em". Thiếu goi thì "bạn" - "tôi"; thiếu xung thì tự suy từ goi
//   &nv=nu             hình dáng: nam, nu, be, gia, cao, meo, tho, gau; nhiều khách thì cách nhau bằng dấu phẩy
//   &luc=dem           vào lúc: ngay, chieu, dem
//   &gio=9h30           giờ mời khách tới (9h30, 9:30, 14h); thiếu hay sai thì lấy EVENT.time
//   &loi=2              kịch bản lời mời 1, 2, 3 của vai đó (LETTERS trong story.ts); thiếu thì tự chọn theo tên
import { EVENT } from "../config.ts";
import { rng } from "./map.ts";

export type Look = { hair: string; shirt: string; pants: string; inner: string; skin: string; style: "bob" | "short" | "long" | "twin" | "bun"; ears?: Ears; glasses: boolean; size: number };
export type Ears = "cao" | "meo" | "tho" | "gau";
export type Friend = { name: string; look: Look };
export type Cast = { friends: Friend[]; ai: string; goi: string; toi: string; me: string; luc: Luc; time: string; role: Role; loi: number };
export type Role = "ban" | "nhom" | "anhchi" | "em" | "be" | "thayco" | "cochu" | "ongba" | "bome" | "may";
export type Luc = "ngay" | "chieu" | "dem";
type Query = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined, max: number) => (typeof v === "string" ? v.normalize("NFC").replace(/[^\p{L}\p{M}\p{N} .'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, max).trim() : "");
export const ANON = "Người giấu tên"; // link không có tên khách
export const MAX = 7; // tối đa bảy người một nhóm
const list = (v: string | string[] | undefined) => (typeof v === "string" ? v.split(",").map((s) => one(s, 18)).filter(Boolean).slice(0, MAX) : []);
/** Tên trùng nhau thì thêm số: Lan, Lan 2, Lan 3 (giữ đúng thứ tự trong link). */
const apart = (names: string[]) => names.map((n, i) => { const k = names.slice(0, i).filter((m) => m.toLowerCase() === n.toLowerCase()).length; return k ? `${n.slice(0, 15)} ${k + 1}` : n; });
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
export const cap = (s: string) => s.charAt(0).toLocaleUpperCase("vi") + s.slice(1);

// Phú xưng gì khi gọi khách như vậy
export const SELF: Record<string, string> = { anh: "em", chị: "em", "anh chị": "em", "các anh chị": "em", "thầy cô": "em", thầy: "em", cô: "cháu", chú: "cháu", bác: "cháu", dì: "cháu", cậu: "cháu", mợ: "cháu", thím: "cháu", dượng: "cháu", "cô chú": "cháu", "hai bác": "cháu", ông: "cháu", bà: "cháu", "ông bà": "cháu", em: "anh", "các em": "anh", bé: "anh", cháu: "chú", con: "chú", bố: "con", mẹ: "con", "bố mẹ": "con", mày: "tao", "chúng mày": "tao" };
const HER = ["chị", "cô", "bà", "dì", "mợ", "thím", "mẹ"], HIM = ["anh", "thầy", "chú", "ông", "cậu", "dượng", "bố"], OLD = ["ông", "bà", "ông bà"], KID = ["bé", "cháu", "con"];

const HAIR = ["#6b3d26", "#3a2419", "#8c5a34", "#2b2230", "#a8683c", "#4a2c3a"], SHIRT = ["#3fa79a", "#e8806a", "#7f8fe0", "#f0b03f", "#d97bab", "#6fae4f", "#5aa6d6", "#b07ad0"], PANTS = ["#5b7fc0", "#7a5a48", "#4d6b5c", "#6a5f9a", "#8a6f9c"], INNER = ["#fff3dc", "#ffe1e1", "#e4f4ff", "#fff8b8"], SKIN = ["#ffd2bb", "#ffdcc8", "#f5c19f", "#ffcdb0"];

/** Cùng một tên thì lần nào vào cũng ra cùng một nhân vật. */
export function look(name: string, goi = "", nv = ""): Look {
  let h = 2166136261;
  for (const c of name.toLowerCase()) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  const rnd = rng(h), pick = <X,>(a: readonly X[]) => a[Math.floor(rnd() * a.length)], kind = plain(nv);
  const all = { nu: ["bob", "long", "twin", "bun"], nam: ["short"], any: ["bob", "short", "bun", "short"] } as const;
  const base = { hair: pick(HAIR), shirt: pick(SHIRT), pants: pick(PANTS), inner: pick(INNER), skin: pick(SKIN) };
  const she = kind === "nu" || (kind !== "nam" && HER.includes(goi)), he = kind === "nam" || (kind !== "nu" && HIM.includes(goi));
  const style = pick(all[she ? "nu" : he ? "nam" : "any"]), old = kind === "gia" || (!kind && OLD.includes(goi)), kid = kind === "be" || (!kind && KID.includes(goi));
  const ears = (["cao", "meo", "tho", "gau"] as const).find((e) => e === kind);
  return { ...base, style, ears, hair: old ? "#e3dfda" : ears === "cao" ? "#e07b35" : base.hair, glasses: old || rnd() < 0.2, size: kid ? 0.82 : 1 };
}

/** Cả nhóm đứng cạnh nhau phải nhìn ra từng người: trùng màu áo thì đổi sang màu áo chưa ai mặc, trùng tóc và kiểu tóc thì đổi màu tóc. */
export function distinct(looks: Look[]): Look[] {
  const shirts = new Set<string>(), heads = new Set<string>();
  return looks.map((l) => {
    let { shirt, hair } = l;
    for (let k = SHIRT.indexOf(shirt) + 1; shirts.has(shirt) && shirts.size < SHIRT.length; k++) shirt = SHIRT[k % SHIRT.length];
    if (hair !== "#e3dfda" && l.ears !== "cao") for (let k = HAIR.indexOf(hair) + 1; heads.has(hair + l.style) && k < HAIR.indexOf(hair) + HAIR.length + 1; k++) hair = HAIR[k % HAIR.length];
    shirts.add(shirt); heads.add(hair + l.style);
    return { ...l, shirt, hair };
  });
}

/** Vai của khách, để chọn lời mời. "cô" mà Phú xưng "em" là cô giáo, còn lại là cô trong nhà. */
const roleOf = (goi: string, toi: string, n: number): Role => {
  const has = (...w: string[]) => goi.split(" ").some((x) => w.includes(x));
  return has("mày") ? "may" : has("bố", "mẹ") ? "bome" : has("ông", "bà") ? "ongba" : has("thầy") || (goi === "cô" && toi === "em") ? "thayco" : has("bé", "cháu", "con") ? "be" : has("em") ? "em" : has("anh", "chị") ? "anhchi" : has("cô", "chú", "bác", "dì", "cậu", "mợ", "thím", "dượng") ? "cochu" : n >= 4 ? "nhom" : "ban";
};
/** "9h30", "9:30", "9h" thành "09:30", "09:00"; không đọc được thì là giờ lễ trong config. */
const clock = (v: Query[string]) => { const m = typeof v === "string" && /^([01]?\d|2[0-3])\s*[h:]\s*([0-5]\d)?$/i.exec(v.trim()); return m ? `${m[1].padStart(2, "0")}:${m[2] ?? "00"}` : EVENT.time; };

export function cast(q: Query): Cast {
  const names = apart(list(q.to)), nv = list(q.nv), raw = one(q.goi, 14).toLowerCase(), many = names.length > 1;
  const xung = one(q.xung, 14).toLowerCase(), goi = raw || (many ? "các bạn" : "bạn"), toi = xung || SELF[goi] || "tôi", friendly = !raw || /bạn/.test(raw), rude = /^(mày|chúng mày)$/.test(goi);
  const all = many ? `${names.slice(0, -1).join(", ")} và ${names.at(-1)}` : (names[0] ?? "");
  const luc = plain(one(q.luc, 8));
  return {
    friends: ((n) => { const looks = distinct(n.map((name, i) => look(name, i ? "" : goi, nv[i]))); return n.map((name, i) => ({ name, look: looks[i] })); })(names.length ? names : [ANON]),
    ai: !all ? ANON : friendly || rude ? all : `${all.toLowerCase()} `.startsWith(`${goi} `) ? goi + all.slice(goi.length) : `${goi} ${all}`, // cách gọi kèm tên: "chị Lan"; tên đã là "Bà Năm" thì thôi, chỉ viết thường chữ "bà"; "mày" thì chỉ gọi tên
    goi, toi,
    me: friendly ? (xung ? "mình" : "tôi") : rude ? "tao" : goi, // khách tự xưng khi đáp lời
    luc: luc === "dem" || luc === "chieu" ? luc : "ngay",
    time: clock(q.gio),
    role: roleOf(goi, toi, names.length),
    loi: /^[1-3]$/.test(String(q.loi)) ? Number(q.loi) - 1 : [...all].reduce((h, c) => h + c.codePointAt(0)!, 0) % 3, // cùng một tên thì luôn cùng một lời
  };
}

// Điền xưng hô vào lời thoại: {ai} {goi} {toi} {me}, giờ mời {time}, viết hoa chữ đầu thì cho ra chữ hoa.
/** Điền vào lời thoại; {p1} {p2}…: tên bạn đi cùng thứ nhất, thứ hai… (thiếu người thì là "mọi người"). */
export const say = (c: Cast, line: string) => line.replace(/\{(ai|goi|toi|me|time|p\d)\}/gi, (_, k: string) => { const key = k.toLowerCase(), v = key[0] === "p" ? (c.friends[+key.slice(1)]?.name ?? "mọi người") : c[key as "ai"]; return k[0] < "a" ? cap(v) : v; });
