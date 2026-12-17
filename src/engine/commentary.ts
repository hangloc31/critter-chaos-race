import type { DramaEventType } from '../types/race';

const DRAMA_TEMPLATES: Record<DramaEventType, string[]> = {
  chili_fire: [
    '🔥 {name} cắn nhầm trái ớt chỉ thiên, phun lửa phóng như bay!',
    '🌶️ Cay xè đầu lưỡi! {name} bốc khói đầu bứt tốc cực gắt!',
    '🔥 {name} hóa rồng phun lửa sau pha ăn ớt định mệnh!',
  ],
  rocket: [
    '🚀 {name} vừa bật tên lửa phản lực sau lưng, bỏ xa đối thủ!',
    '🚀 Không ai cản nổi {name}! Tên lửa kích hoạt ở tốc độ ánh sáng!',
    '🚀 {name} gắn tên lửa tăng áp, bay vèo lên tốp đầu!',
  ],
  boba_boost: [
    '🧋 {name} làm 1 ngụm trà sữa full topping, năng lượng tràn trề!',
    '🧋 Có trà sữa là có tất cả — {name} tăng tốc mượt mà!',
    '🧋 {name} vừa nạp đường trà sữa trân châu, chạy hăng hẳn lên!',
  ],
  sleep: [
    '💤 Trời ơi {name} đang chạy bỗng lăn ra ngủ gật giữa đường!',
    '💤 Deadline chưa tới nên {name} tranh thủ chợp mắt 2 giây...',
    '💤 {name} buồn ngủ ngang hông, tụt lại phía sau rồi!',
  ],
  banana_slip: [
    '🍌 Ối dồi ôi! {name} đạp trúng vỏ chuối xoay vòng vòng!',
    '🍌 Ai vứt vỏ chuối ra đường làm {name} trượt dài thế kia?!',
    '🍌 Pha trượt vỏ chuối đi vào lòng đất của {name}!',
  ],
  ufo_beam: [
    '🛸 Người ngoài hành tinh vừa chiếu tia hút nhẹ {name} lên trời!',
    '🛸 Đĩa bay UFO xuất hiện bất ngờ làm chậm bước chạy của {name}!',
    '🛸 {name} bị UFO chọn làm khách mời đặc biệt giữa đường đua!',
  ],
};

export function pickDramaCommentary(type: DramaEventType, name: string): string {
  const pool = DRAMA_TEMPLATES[type];
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  return tpl.replace('{name}', name);
}

export function pickLeadChangeCommentary(name: string): string {
  const pool = [
    `⚡ ${name} vừa soán ngôi Top 1 cực kỳ ngoạn mục!`,
    `👑 Ngôi đầu đổi chủ! ${name} đang dẫn đoàn!`,
    `🏁 ${name} bứt phá vươn lên vị trí số 1!`,
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickFinalSprintCommentary(leaderName: string): string {
  return `🚨 5 GIÂY CUỐI CÙNG! ${leaderName} đang dẫn đầu, mọi thứ vẫn có thể lật kèo!`;
}
