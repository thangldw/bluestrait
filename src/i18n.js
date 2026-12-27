// Interface language: English, Vietnamese or Japanese. `t("English text", { n: 3 })` returns the translation,
// falling back to the English text, with {name} placeholders filled in. Mission briefs and the story films stay in English.
import { readStore, writeStore } from "./storage.js";
import viContent from "./content/vi.js";
import jaContent from "./content/ja.js";
import added from "./content/ui.js";

export const LANGS = [{ id: "en", name: "English" }, { id: "vi", name: "Tiếng Việt" }, { id: "ja", name: "日本語" }];

const VI = {
  "Workshop": "Xưởng", "WORKSHOP": "XƯỞNG NÂNG CẤP", "Engine": "Động cơ", "Armour": "Giáp", "+4% speed": "+4% tốc độ", "+8% hull": "+8% độ bền", "+8% gun damage": "+8% sát thương súng", "MAX": "TỐI ĐA",
  "REPLAY": "PHÁT LẠI", "Skip": "Bỏ qua", "Replay last kill": "Xem lại pha hạ địch cuối", "Narration": "Thuyết minh", "Locked: {hint}": "Chưa mở: {hint}", "Rank: {name}": "Cấp: {name}", "Graphics": "Đồ họa", "Low": "Thấp", "Medium": "Vừa", "High": "Cao", "Ultra": "Siêu cao",
  "Take off": "Cất cánh", "Fly again": "Bay lại", "Next mission": "Màn tiếp theo", "Sound": "Âm thanh", "Story films": "Phim lịch sử", "Reduced motion": "Giảm chuyển động", "FPS counter": "Hiện FPS", "Campaigns": "Chiến dịch", "Hangar": "Nhà chứa", "Profile": "Hồ sơ", "Menu": "Menu", "Language": "Ngôn ngữ",
  "SCORE": "ĐIỂM", "KILLS": "HẠ", "WAVE": "ĐỢT", "BEST": "KỶ LỤC", "ENDLESS": "VÔ TẬN", "Survival": "Sinh tồn", "LOCKED": "KHÓA", "MISSION {n}": "MÀN {n}",
  "Watch the story ›": "Xem phim ›", "MISSION COMPLETE": "HOÀN THÀNH", "MISSION FAILED": "THẤT BẠI", "SHOT DOWN": "BỊ BẮN RƠI", "NEW BEST": "KỶ LỤC MỚI", "TODAY'S BEST": "KỶ LỤC HÔM NAY",
  "{n} targets down": "Hạ {n} mục tiêu", "{n} target down": "Hạ {n} mục tiêu", "Too many bombers reached {name}": "Quá nhiều máy bay ném bom tới {name}",
  "Waves keep coming and get harder. How long can you hold the strait?": "Từng đợt địch kéo đến, mỗi lúc một khó. Bạn giữ eo biển được bao lâu?",
  "Hostile fighters are over the islands. Point your nose at one and the guns open up by themselves; when the diamond locks, send a missile.": "Tiêm kích địch đang bay trên quần đảo. Hướng mũi máy bay vào chúng, súng sẽ tự bắn; khi ô kim cương khóa mục tiêu, phóng tên lửa.",
  "Each mission opens with a short film of what really happened, then you fly it.": "Mỗi màn mở đầu bằng một đoạn phim ngắn về sự kiện có thật, rồi bạn bay chính trận đó.",
  "AIR COMBAT OVER THE STRAIT": "KHÔNG CHIẾN TRÊN EO BIỂN",
  "Left thumb": "Ngón cái trái", "drag to steer": "kéo để lái", "Guns": "Súng", "fire on their own on target": "tự bắn khi nhắm trúng", "missile on lock": "tên lửa khi khóa", "Burner": "Tăng tốc", "hold for speed": "giữ để tăng tốc",
  "Mouse": "Chuột", "the nose follows the cursor": "mũi máy bay theo con trỏ", "guns": "súng", "missile": "tên lửa", "afterburner": "tăng tốc", "cockpit / chase view": "góc nhìn buồng lái / phía sau", "pause": "tạm dừng",
  "stick · A/RT guns · B/RB missile · LT burner · Start pause": "cần · A/RT súng · B/RB tên lửa · LT tăng tốc · Start tạm dừng", "Gamepad": "Tay cầm",
  "Paused": "Tạm dừng", "Resume": "Tiếp tục", "Restart": "Chơi lại", "Quit to title": "Về màn hình chính", "Save photo": "Lưu ảnh", "resumes": "để tiếp tục",
  "TODAY'S CONTRACTS · +{xp} XP EACH": "HỢP ĐỒNG HÔM NAY · +{xp} XP MỖI CÁI", "Pip's gift collected": "Đã nhận quà của Pip", "Logbook · {n}/{total} aircraft": "Sổ bay · {n}/{total} máy bay",
  "Pilot's logbook": "Sổ bay của phi công", "{n} of {total} aircraft logged. Fly one or shoot one down to add it.": "Đã ghi {n}/{total} máy bay. Lái hoặc bắn rơi một chiếc để thêm vào.", "Close logbook": "Đóng sổ bay",
  "Shoot down 15 aircraft": "Bắn rơi 15 máy bay", "Shoot down 40 aircraft": "Bắn rơi 40 máy bay", "Down 2 enemy aces": "Hạ 2 ace địch", "Stop 6 bombers": "Chặn 6 máy bay ném bom", "Sink 2 ships": "Đánh chìm 2 tàu",
  "Grab 4 pickups": "Nhặt 4 vật phẩm", "Get a 4-kill streak": "Hạ liên tiếp 4 chiếc", "Win 2 missions": "Thắng 2 màn", "Win a mission with 3 stars": "Thắng một màn 3 sao", "Fly 3 sorties": "Bay 3 lượt", "Clear 2 waves without a hit": "Qua 2 đợt không trúng đạn",
  "DAILY SORTIE": "XUẤT KÍCH HẰNG NGÀY", "Daily Sortie": "Xuất kích hằng ngày", "Fly today's sortie": "Bay lượt hôm nay", "Not flown today": "Hôm nay chưa bay", "Best {n}": "Cao nhất {n}",
  "PILOT RANK {n}": "CẤP BẬC {n}", "GUNS ONLY": "CHỈ CÓ SÚNG", "MISSILES": "TÊN LỬA", "BOMBS": "BOM", "HOSTILE": "ĐỊCH", "FLAGSHIP": "SOÁI HẠM", "COCKPIT": "BUỒNG LÁI", "CHASE": "PHÍA SAU", "BOOST": "TĂNG TỐC", "BURNER": "TĂNG TỐC", "GUNS": "SÚNG",
  "BANDITS INBOUND": "ĐỊCH ĐANG ĐẾN", "BOMBERS INBOUND": "MÁY BAY NÉM BOM ĐANG ĐẾN", "CARRIERS SIGHTED": "PHÁT HIỆN TÀU SÂN BAY", "SHIPS SIGHTED": "PHÁT HIỆN TÀU", "FLAGSHIP INBOUND": "SOÁI HẠM ĐANG ĐẾN", "SKY CLEAR": "BẦU TRỜI SẠCH", "WAVE {n}": "ĐỢT {n}",
  "BOMBER THROUGH TO {name}": "MÁY BAY NÉM BOM LỌT TỚI {name}", "PHOTO SAVED": "ĐÃ LƯU ẢNH", "Protect {name}": "Bảo vệ {name}", "Clear every wave": "Quét sạch mọi đợt", "Survive as long as you can": "Trụ càng lâu càng tốt",
  "Tap or press Space to continue": "Chạm hoặc nhấn Space để tiếp tục", "Fly the mission": "Bay màn này", "Skip film": "Bỏ qua phim",
  "Choose your aircraft": "Chọn máy bay", "Choose a mission": "Chọn màn", "Campaign": "Chiến dịch",
  "Your browser can't run WebGL yet": "Trình duyệt của bạn chưa hỗ trợ WebGL", "Something went wrong": "Đã có lỗi xảy ra", "Reload": "Tải lại",
  "Blue Strait draws its islands and aircraft with WebGL. Try one of these, then reload:": "Blue Strait vẽ đảo và máy bay bằng WebGL. Hãy thử một trong các cách sau rồi tải lại trang:",
  "Turn on hardware acceleration in your browser settings.": "Bật tăng tốc phần cứng trong cài đặt trình duyệt.",
  "Update your browser, or open the game in a current Chrome, Edge, Firefox or Safari.": "Cập nhật trình duyệt, hoặc mở game bằng Chrome, Edge, Firefox hay Safari bản mới.",
  "Close other tabs with 3D content; the graphics card may be out of contexts.": "Đóng các tab khác có nội dung 3D; card đồ họa có thể đã hết chỗ.",
  "The game hit an error it could not recover from. Your progress is saved on this device.": "Game gặp lỗi không tự khắc phục được. Tiến trình của bạn vẫn được lưu trên máy này.",
  "Export save": "Xuất file lưu", "Import save": "Nhập file lưu", "Save file downloaded": "Đã tải file lưu", "This browser can't export the save": "Trình duyệt này không xuất được file lưu", "Replace this browser's progress with the file? This can't be undone.": "Thay tiến trình trên trình duyệt này bằng file? Không hoàn tác được.", "That file isn't a Blue Strait save": "File này không phải file lưu Blue Strait", "A new version of Blue Strait is ready": "Đã có phiên bản Blue Strait mới", "Later": "Để sau",
};

const JA = {
  "Workshop": "工房", "WORKSHOP": "工房", "Engine": "エンジン", "Armour": "装甲", "+4% speed": "速度 +4%", "+8% hull": "耐久 +8%", "+8% gun damage": "機銃威力 +8%", "MAX": "最大",
  "REPLAY": "リプレイ", "Skip": "スキップ", "Replay last kill": "最後の撃墜をリプレイ", "Narration": "ナレーション", "Locked: {hint}": "未獲得: {hint}", "Rank: {name}": "階級: {name}", "Graphics": "画質", "Low": "低", "Medium": "中", "High": "高", "Ultra": "最高",
  "Take off": "離陸", "Fly again": "もう一度", "Next mission": "次のミッション", "Sound": "サウンド", "Story films": "ストーリー映像", "Reduced motion": "動きを減らす", "FPS counter": "FPS表示", "Campaigns": "キャンペーン", "Hangar": "格納庫", "Profile": "プロフィール", "Menu": "メニュー", "Language": "言語",
  "SCORE": "スコア", "KILLS": "撃墜", "WAVE": "ウェーブ", "BEST": "ベスト", "ENDLESS": "エンドレス", "Survival": "サバイバル", "LOCKED": "ロック中", "MISSION {n}": "ミッション {n}",
  "Watch the story ›": "ストーリーを見る ›", "MISSION COMPLETE": "ミッション完了", "MISSION FAILED": "ミッション失敗", "SHOT DOWN": "撃墜された", "NEW BEST": "自己ベスト", "TODAY'S BEST": "今日のベスト",
  "{n} targets down": "{n} 機撃墜", "{n} target down": "{n} 機撃墜", "Too many bombers reached {name}": "爆撃機が{name}に到達しすぎた",
  "Waves keep coming and get harder. How long can you hold the strait?": "敵は波状に押し寄せ、だんだん手強くなる。どこまで海峡を守れるか？",
  "Hostile fighters are over the islands. Point your nose at one and the guns open up by themselves; when the diamond locks, send a missile.": "島々の上空に敵戦闘機。機首を向ければ機銃は自動で撃つ。ダイヤがロックしたらミサイル発射。",
  "Each mission opens with a short film of what really happened, then you fly it.": "各ミッションは実際の出来事を描く短い映像で始まり、その戦いを自分で飛ぶ。",
  "AIR COMBAT OVER THE STRAIT": "海峡上空の空中戦",
  "Left thumb": "左親指", "drag to steer": "ドラッグで操縦", "Guns": "機銃", "fire on their own on target": "照準に入ると自動射撃", "missile on lock": "ロックでミサイル", "Burner": "加速", "hold for speed": "長押しで加速",
  "Mouse": "マウス", "the nose follows the cursor": "機首がカーソルを追う", "guns": "機銃", "missile": "ミサイル", "afterburner": "アフターバーナー", "cockpit / chase view": "コックピット / 追尾視点", "pause": "一時停止",
  "stick · A/RT guns · B/RB missile · LT burner · Start pause": "スティック · A/RT 機銃 · B/RB ミサイル · LT 加速 · Start 一時停止", "Gamepad": "ゲームパッド",
  "Paused": "一時停止中", "Resume": "再開", "Restart": "やり直す", "Quit to title": "タイトルへ", "Save photo": "写真を保存", "resumes": "で再開",
  "TODAY'S CONTRACTS · +{xp} XP EACH": "今日の契約 · 各 +{xp} XP", "Pip's gift collected": "ピップのプレゼント受取済み", "Logbook · {n}/{total} aircraft": "航空日誌 · {n}/{total} 機",
  "Pilot's logbook": "パイロットの航空日誌", "{n} of {total} aircraft logged. Fly one or shoot one down to add it.": "{total} 機中 {n} 機を記録。乗るか撃墜すると追加される。", "Close logbook": "日誌を閉じる",
  "Shoot down 15 aircraft": "15 機撃墜", "Shoot down 40 aircraft": "40 機撃墜", "Down 2 enemy aces": "敵エースを 2 機撃墜", "Stop 6 bombers": "爆撃機を 6 機阻止", "Sink 2 ships": "艦船を 2 隻撃沈",
  "Grab 4 pickups": "アイテムを 4 個取る", "Get a 4-kill streak": "4 機連続撃墜", "Win 2 missions": "ミッションを 2 回クリア", "Win a mission with 3 stars": "星 3 つでクリア", "Fly 3 sorties": "3 回出撃", "Clear 2 waves without a hit": "被弾なしで 2 ウェーブ突破",
  "DAILY SORTIE": "デイリー出撃", "Daily Sortie": "デイリー出撃", "Fly today's sortie": "今日の出撃へ", "Not flown today": "今日は未出撃", "Best {n}": "ベスト {n}",
  "PILOT RANK {n}": "階級 {n}", "GUNS ONLY": "機銃のみ", "MISSILES": "ミサイル", "BOMBS": "爆弾", "HOSTILE": "敵機", "FLAGSHIP": "旗艦", "COCKPIT": "コックピット", "CHASE": "追尾", "BOOST": "加速", "BURNER": "加速", "GUNS": "機銃",
  "BANDITS INBOUND": "敵機接近", "BOMBERS INBOUND": "爆撃機接近", "CARRIERS SIGHTED": "空母発見", "SHIPS SIGHTED": "艦船発見", "FLAGSHIP INBOUND": "旗艦接近", "SKY CLEAR": "空域クリア", "WAVE {n}": "ウェーブ {n}",
  "BOMBER THROUGH TO {name}": "爆撃機が{name}に到達", "PHOTO SAVED": "写真を保存", "Protect {name}": "{name}を守れ", "Clear every wave": "全ウェーブを突破", "Survive as long as you can": "できるだけ生き残れ",
  "Tap or press Space to continue": "タップまたはスペースで続ける", "Fly the mission": "ミッションへ", "Skip film": "映像をスキップ",
  "Choose your aircraft": "機体を選択", "Choose a mission": "ミッションを選択", "Campaign": "キャンペーン",
  "Your browser can't run WebGL yet": "このブラウザはまだ WebGL に対応していません", "Something went wrong": "問題が発生しました", "Reload": "再読み込み",
  "Blue Strait draws its islands and aircraft with WebGL. Try one of these, then reload:": "Blue Strait は島や機体を WebGL で描画します。次のいずれかを試してから再読み込みしてください。",
  "Turn on hardware acceleration in your browser settings.": "ブラウザ設定でハードウェアアクセラレーションをオンにする。",
  "Update your browser, or open the game in a current Chrome, Edge, Firefox or Safari.": "ブラウザを更新するか、最新の Chrome、Edge、Firefox、Safari で開く。",
  "Close other tabs with 3D content; the graphics card may be out of contexts.": "3D を使う他のタブを閉じる（GPU のコンテキストが足りない可能性があります）。",
  "The game hit an error it could not recover from. Your progress is saved on this device.": "回復できないエラーが発生しました。進行状況はこの端末に保存されています。",
  "Export save": "セーブを書き出す", "Import save": "セーブを読み込む", "Save file downloaded": "セーブファイルを保存しました", "This browser can't export the save": "このブラウザではセーブを書き出せません", "Replace this browser's progress with the file? This can't be undone.": "このブラウザの進行状況をファイルの内容で置き換えますか？元に戻せません。", "That file isn't a Blue Strait save": "Blue Strait のセーブファイルではありません", "A new version of Blue Strait is ready": "Blue Strait の新しいバージョンがあります", "Later": "あとで",
};
const DICTS = { vi: VI, ja: JA };
for (const [en, [vi, ja]] of Object.entries(added)) { VI[en] = vi; JA[en] = ja; }

const guess = () => { const l = (typeof navigator !== "undefined" && navigator.language) || "en"; return l.startsWith("vi") ? "vi" : l.startsWith("ja") ? "ja" : "en"; };
let lang = (() => { const v = readStore("strait-lang", ""); return DICTS[v] || v === "en" ? v : guess(); })();
export const getLang = () => lang;
if (typeof document !== "undefined") document.documentElement.lang = lang;   // the support dialog and screen readers go by this
export function setLang(id) { lang = DICTS[id] || id === "en" ? id : "en"; writeStore("strait-lang", lang); if (typeof document !== "undefined") document.documentElement.lang = lang; }
export function t(text, vars) {
  let out = (DICTS[lang] && DICTS[lang][text]) || text;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  return out;
}

const CONTENT = { vi: viContent, ja: jaContent };
// Translated content: tc("briefs", missionId), tc("scenes", "midway-attack#0") -> [title, body], tc("ranks", 2)...
// Returns undefined in English or when there is no translation, so callers fall back to the English source.
export function tc(section, key) { return CONTENT[lang]?.[section]?.[key]; }
