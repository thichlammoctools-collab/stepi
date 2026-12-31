// Nội dung bài tập: động tác, chuỗi 32 nhịp, giãn cơ, 12 buổi.
// Toạ độ sàn: x sang phải, z ra trước (về phía bục). Bục nằm giữa gốc toạ độ, người đứng ở z = -0.42.
const HOME_Z = -0.42;
// Mỗi nhịp: chân nào, chữ ngắn, đặt ở đâu, kiểu gì (d đặt trọn, t chạm mũi, k nâng gối, c móc gót), yaw = hướng người.
const S = (f, lab, x, z, k = 'd', more = {}) => ({ f, lab, x, z, k, ...more });
const MOVES = {
  march: { name: 'Đi tại chỗ', flip: false, say: 'Đi tại chỗ, thả lỏng vai',
    steps: [S('R', 'bước', .11, HOME_Z, 'd', { lift: .12 }), S('L', 'bước', -.11, HOME_Z, 'd', { lift: .12 }), S('R', 'bước', .11, HOME_Z, 'd', { lift: .12 }), S('L', 'bước', -.11, HOME_Z, 'd', { lift: .12 })],
    how: 'Nhấc từng chân theo nhịp, đặt xuống nhẹ bằng cả bàn chân.', tip: 'Vai thả lỏng, mắt nhìn trước', err: 'Giậm mạnh gót xuống sàn.', easy: 'Đi nhỏ bước hơn, tay buông.' },
  touch: { name: 'Bước chạm ngang', flip: false, say: 'Bước chạm ngang, sang phải trước', sayL: 'Bước chạm ngang, sang trái trước',
    steps: [S('R', 'ngang', .42, HOME_Z), S('L', 'chạm', .21, HOME_Z, 't'), S('L', 'ngang', -.11, HOME_Z), S('R', 'chạm', .11, HOME_Z, 't')],
    how: 'Bước một chân sang ngang, chân kia khép lại chạm nhẹ. Rồi đổi bên.', tip: 'Gối hơi chùng, không khoá thẳng', err: 'Dồn hết người lên chân chạm nên không kịp đổi bên.', easy: 'Bước ngắn hơn.' },
  tap: { name: 'Chạm bục', flip: false, say: 'Chạm bục, chân phải trước', sayL: 'Chạm bục, chân trái trước',
    steps: [S('R', 'chạm', .11, -.09, 't'), S('R', 'về', .11, HOME_Z), S('L', 'chạm', -.11, -.09, 't'), S('L', 'về', -.11, HOME_Z)],
    how: 'Chạm nhẹ mũi chân lên bục rồi đưa về. Đổi chân.', tip: 'Chạm nhẹ thôi, trọng lượng ở chân trụ', err: 'Dậm mạnh lên bục, người chúi theo.', easy: 'Chạm mũi chân ra trước, trên sàn.' },
  basic: { name: 'Bước cơ bản', flip: false, say: 'Bước cơ bản, chân phải dẫn', sayL: 'Bước cơ bản, chân trái dẫn',
    steps: [S('R', 'lên', .11, 0), S('L', 'lên', -.11, 0), S('R', 'xuống', .11, HOME_Z), S('L', 'xuống', -.11, HOME_Z)],
    how: 'Lên, lên, xuống, xuống. Chân nào lên trước thì xuống trước.', tip: 'Đặt trọn bàn chân, gót không treo ngoài mép', err: 'Gót treo ngoài mép bục, hoặc cúi người để kéo mình lên.', easy: 'Bước tới và lùi trên sàn, cùng nhịp.' },
  vstep: { name: 'Bước chữ V', flip: false, say: 'Bước chữ V, chân phải dẫn', sayL: 'Bước chữ V, chân trái dẫn', wide: true,
    steps: [S('R', 'lên rộng', .33, 0, 'd', { ty: .3 }), S('L', 'lên rộng', -.33, 0, 'd', { ty: -.3 }), S('R', 'về giữa', .11, HOME_Z), S('L', 'về giữa', -.11, HOME_Z)],
    how: 'Lên bục hai chân mở rộng, xuống thì khép về giữa, như vẽ chữ V.', tip: 'Gối đi cùng hướng mũi chân', err: 'Gối đổ vào trong khi chân mở rộng.', easy: 'Bước rộng ra trước rồi khép về, trên sàn.' },
  knee: { name: 'Nâng gối', flip: true, say: 'Nâng gối, chân phải lên trước', sayL: 'Nâng gối, chân trái lên trước',
    steps: [S('R', 'lên', .05, 0), S('L', 'nâng gối', -.13, 0, 'k'), S('L', 'xuống', -.11, HOME_Z), S('R', 'xuống', .11, HOME_Z)],
    how: 'Một chân lên trụ giữa bục, chân kia nâng gối tới ngang hông rồi xuống trước. Lần sau tự đổi chân dẫn.', tip: 'Đứng cao trên chân trụ, ngực mở', err: 'Ngả lưng ra sau để kéo gối lên cao.', easy: 'Nâng gối thấp, trên sàn.' },
  curl: { name: 'Móc gót sau', flip: true, say: 'Móc gót, chân phải lên trước', sayL: 'Móc gót, chân trái lên trước',
    steps: [S('R', 'lên', .05, 0), S('L', 'móc gót', -.13, 0, 'c'), S('L', 'xuống', -.11, HOME_Z), S('R', 'xuống', .11, HOME_Z)],
    how: 'Một chân lên trụ, chân kia gập gót về phía mông rồi xuống trước. Lần sau tự đổi chân dẫn.', tip: 'Gối chân móc chỉ xuống sàn', err: 'Ưỡn lưng, đá gót quá mạnh.', easy: 'Móc gót trên sàn.' },
  repeat: { name: 'Lặp gối ba lần', flip: true, say: 'Lặp gối ba lần, chân phải trụ', sayL: 'Lặp gối ba lần, chân trái trụ',
    steps: [S('R', 'lên', .05, 0), S('L', 'gối 1', -.13, 0, 'k'), S('L', 'chạm sàn', -.13, HOME_Z, 't'), S('L', 'gối 2', -.13, 0, 'k'), S('L', 'chạm sàn', -.13, HOME_Z, 't'), S('L', 'gối 3', -.13, 0, 'k'), S('L', 'xuống', -.11, HOME_Z), S('R', 'xuống', .11, HOME_Z)],
    how: 'Chân trụ ở yên trên bục, chân kia nâng gối ba lần, giữa mỗi lần chạm nhẹ xuống sàn.', tip: 'Gối trụ hơi chùng, đừng khoá thẳng', err: 'Dồn cả người xuống chân chạm sàn.', easy: 'Hai lần gối, hoặc làm trên sàn.' },
  over: { name: 'Qua bục', flip: true, say: 'Qua bục, chân phải trước', sayL: 'Qua bục, chân trái trước',
    steps: [S('R', 'lên', .02, .08, 'd', { yaw: -1.35 }), S('L', 'lên', -.02, -.09, 'd', { yaw: -1.35 }), S('R', 'xuống', .02, .44, 'd', { yaw: -1.35 }), S('L', 'chạm', -.02, .28, 't', { yaw: -1.35 }),
      S('L', 'lên', -.02, -.09, 'd', { yaw: -1.35 }), S('R', 'lên', .02, .08, 'd', { yaw: -1.35 }), S('L', 'xuống', -.11, HOME_Z, 'd', { yaw: -.6 }), S('R', 'xuống', .11, HOME_Z, 'd', { yaw: 0 })],
    how: 'Xoay ngang người, bước lên rồi xuống phía bên kia bục, chạm chân, sau đó đi về. Lần sau tự đổi chân dẫn.', tip: 'Xuống hẳn sàn rồi mới xoay người', err: 'Xoay người khi một chân còn chịu lực trên bục.', easy: 'Đi ngang qua vị trí bục, trên sàn.' },
  turn: { name: 'Bước xoay', flip: true, say: 'Bước xoay, chân phải dẫn', sayL: 'Bước xoay, chân trái dẫn',
    steps: [S('R', 'lên', .26, 0, 'd', { yaw: .25 }), S('L', 'lên', -.22, 0, 'd', { yaw: -.15 }), S('R', 'xoay xuống', .07, HOME_Z, 'd', { yaw: -.6 }), S('L', 'chạm', -.13, HOME_Z, 't', { yaw: -.6 })],
    how: 'Lên bục mở rộng, rồi xoay nhẹ người khi bước xuống, chân sau chạm sàn. Lần sau xoay về phía kia.', tip: 'Xoay bằng cả hông, gối theo mũi chân', err: 'Xoay gối khi bàn chân còn dính mặt bục.', easy: 'Bước ngang rồi xoay nhẹ, trên sàn.' },
  lshape: { name: 'Bước chữ L', flip: true, say: 'Chữ L, sang phải trước', sayL: 'Chữ L, sang trái trước',
    steps: [S('R', 'ngang', .45, HOME_Z), S('L', 'chạm', .24, HOME_Z, 't'), S('L', 'ngang về', -.11, HOME_Z), S('R', 'chạm', .11, HOME_Z, 't'), S('R', 'lên', .05, 0), S('L', 'nâng gối', -.13, 0, 'k'), S('L', 'xuống', -.11, HOME_Z), S('R', 'xuống', .11, HOME_Z)],
    how: 'Đi ngang một bước trên sàn rồi về giữa, sau đó lên bục nâng gối. Đường đi giống chữ L.', tip: 'Về đúng giữa bục rồi mới bước lên', err: 'Bước lên khi còn lệch khỏi giữa bục.', easy: 'Bước ngang, nâng gối trên sàn.' },
  lunge: { name: 'Chùng chân trên bục', flip: false, say: 'Lên bục rồi chùng chân, chân phải trước', sayL: 'Lên bục rồi chùng chân, chân trái trước',
    steps: [S('R', 'lên', .1, .02), S('L', 'lên', -.1, .02), S('R', 'chùng', .1, -.46, 't'), S('R', 'thu về', .1, .02), S('L', 'chùng', -.1, -.46, 't'), S('L', 'thu về', -.1, .02), S('R', 'xuống', .11, HOME_Z), S('L', 'xuống', -.11, HOME_Z)],
    how: 'Đứng trên bục, đưa một mũi chân chạm sàn phía sau và hạ hông vừa phải, rồi thu về. Đổi bên.', tip: 'Trọng lượng ở chân trên bục, gối không quá mũi chân', err: 'Dồn cả người xuống chân phía sau.', easy: 'Chùng chân trên sàn, biên độ nhỏ.' },
  straddle: { name: 'Bước dọc bục', flip: false, say: 'Xoay ngang người, bước dọc bục',
    steps: [S('R', 'lên', .02, -.08, 'd', { yaw: 1.45 }), S('L', 'lên', -.02, .09, 'd', { yaw: 1.45 }), S('R', 'xuống bên', .02, -.33, 'd', { yaw: 1.45 }), S('L', 'xuống bên', -.02, .33, 'd', { yaw: 1.45 }),
      S('R', 'lên', .02, -.08, 'd', { yaw: 1.45 }), S('L', 'lên', -.02, .09, 'd', { yaw: 1.45 }), S('R', 'xuống', .11, HOME_Z, 'd', { yaw: .6 }), S('L', 'xuống', -.11, HOME_Z, 'd', { yaw: 0 })],
    how: 'Xoay ngang, lên bục, bước xuống hai bên bục rồi bước lên lại và đi về.', tip: 'Nhìn mép bục trước khi đặt chân', err: 'Đặt chân sát mép nên vướng bục khi bước lên.', easy: 'Bước rộng rồi khép lại, trên sàn.' },
  change: { name: 'Đổi chân dẫn', flip: true, say: 'Giữ chân, đổi chân dẫn', hidden: true,
    steps: [S('R', 'bước', .11, HOME_Z, 'd', { lift: .1 }), S('L', 'bước', -.11, HOME_Z, 'd', { lift: .1 }), S('R', 'bước', .11, HOME_Z, 'd', { lift: .1 }), S('L', 'chạm', -.11, HOME_Z, 't')],
    how: 'Ba bước rồi chạm, chân vừa chạm sẽ dẫn lượt sau.', tip: 'Chân vừa chạm sẽ dẫn lượt sau' }
};
const LIB = ['march', 'touch', 'tap', 'basic', 'vstep', 'knee', 'curl', 'repeat', 'over'];
const LIB2 = ['turn', 'lshape', 'lunge', 'straddle'];

// Chuỗi 32 nhịp: bốn cụm A B C D, mỗi cụm 8 nhịp.
const COMBOS = {
  c0: { name: 'Chuỗi khởi đầu', blocks: [['basic', 'basic'], ['tap', 'tap'], ['basic', 'basic'], ['tap', 'change']] },
  c1: { name: 'Chuỗi 1: Làm quen', blocks: [['basic', 'basic'], ['vstep', 'vstep'], ['tap', 'tap'], ['knee', 'march']] },
  c2: { name: 'Chuỗi 2: Nhịp vui', blocks: [['vstep', 'vstep'], ['touch', 'touch'], ['curl', 'curl'], ['repeat']] },
  c3: { name: 'Chuỗi 3: Qua bục', blocks: [['basic', 'basic'], ['over'], ['vstep', 'vstep'], ['knee', 'knee']] },
  a1: { name: 'Nâng cao 1: Xoay và qua bục', blocks: [['basic', 'basic'], ['over'], ['turn', 'turn'], ['knee', 'knee']] },
  a2: { name: 'Nâng cao 2: Chữ L', blocks: [['lshape'], ['lshape'], ['basic', 'basic'], ['repeat']] },
  a3: { name: 'Nâng cao 3: Chùng và dọc bục', blocks: [['lunge'], ['straddle'], ['basic', 'basic'], ['knee', 'march']] }
};

const STRETCH = [
  ['calfR', 'Giãn bắp chân phải', 'Chân phải lùi sau, gót chạm sàn, gối trước chùng.'],
  ['calfL', 'Giãn bắp chân trái', 'Chân trái lùi sau, gót chạm sàn, gối trước chùng.'],
  ['quadR', 'Giãn đùi trước phải', 'Tay giữ cổ chân sau mông, hai gối gần nhau. Vịn tường nếu cần.'],
  ['quadL', 'Giãn đùi trước trái', 'Tay giữ cổ chân sau mông, hai gối gần nhau. Vịn tường nếu cần.'],
  ['hamR', 'Giãn đùi sau phải', 'Duỗi chân phải ra trước, gập từ hông, lưng dài.'],
  ['hamL', 'Giãn đùi sau trái', 'Duỗi chân trái ra trước, gập từ hông, lưng dài.'],
  ['fold', 'Cúi gập người', 'Gối hơi chùng, thả đầu và tay xuống. Đứng lên thật chậm.'],
  ['gluteR', 'Giãn mông phải', 'Ôm gối phải lên gần ngực. Vịn tường nếu thấy chao.'],
  ['gluteL', 'Giãn mông trái', 'Ôm gối trái lên gần ngực. Vịn tường nếu thấy chao.'],
  ['chest', 'Mở ngực và vai', 'Đan tay sau lưng, mở ngực, thở ra thật chậm.'],
  ['sideR', 'Giãn lườn phải', 'Tay phải vươn qua đầu, nghiêng người sang trái, hông giữ yên.'],
  ['sideL', 'Giãn lườn trái', 'Tay trái vươn qua đầu, nghiêng người sang phải, hông giữ yên.']
];

// Mỗi tuần chỉ tăng một thứ: tuần 1 làm quen, tuần 2 tăng nhịp, tuần 3 thêm hướng đi, tuần 4 nối chuỗi rồi thêm tay.
const SESSIONS = [
  { week: 1, name: 'Đặt trọn bàn chân', goal: 'Thuộc bước cơ bản và chạm bục', focus: 'Trọn bàn chân lên bục', bpm: 108, learn: ['tap', 'basic'], combos: [['c0', 10]] },
  { week: 1, name: 'Vẽ chữ V', goal: 'Thêm bước chữ V, giữ đều nhịp', focus: 'Gối theo mũi chân', bpm: 108, learn: ['basic', 'vstep'], combos: [['c0', 12]] },
  { week: 1, name: 'Chuỗi 1 trọn vẹn', goal: 'Thêm nâng gối, ghép đủ 32 nhịp', focus: 'Đứng cao trên chân trụ', bpm: 108, learn: ['knee'], combos: [['c1', 10]], drill: true },
  { week: 2, name: 'Chuỗi 1 nhanh hơn', goal: 'Giữ chuỗi 1 ở nhịp 114', focus: 'Bước xuống nhẹ, sát bục', bpm: 114, learn: [], combos: [['c1', 10], ['c1', 10]] },
  { week: 2, name: 'Móc gót và bước ngang', goal: 'Thêm móc gót, tự đổi chân dẫn', focus: 'Không ưỡn lưng', bpm: 114, learn: ['touch', 'curl'], combos: [['c1', 12]] },
  { week: 2, name: 'Chuỗi 2 trọn vẹn', goal: 'Thêm lặp gối ba lần, ghép chuỗi 2', focus: 'Gối trụ hơi chùng', bpm: 114, learn: ['repeat'], combos: [['c2', 10]], drill: true },
  { week: 3, name: 'Hai chuỗi xen kẽ', goal: 'Nhớ cả chuỗi 1 và chuỗi 2', focus: 'Thở đều, không nín thở', bpm: 118, learn: [], combos: [['c1', 12], ['c2', 12], ['c1', 8]] },
  { week: 3, name: 'Đi qua bục', goal: 'Học qua bục, đổi hướng an toàn', focus: 'Xuống hẳn rồi mới xoay', bpm: 118, learn: ['over'], combos: [['c2', 12], ['c1', 12]] },
  { week: 3, name: 'Chuỗi 3 trọn vẹn', goal: 'Ghép chuỗi 3 có đổi hướng', focus: 'Mắt nhìn chỗ sắp đặt chân', bpm: 118, learn: [], combos: [['c3', 12], ['c1', 10], ['c2', 8]], drill: true },
  { week: 4, name: 'Nối chuỗi 1 và 2', goal: 'Tập liền 64 nhịp', focus: 'Nghe nhạc để biết lúc đổi', bpm: 118, learn: [], combos: [['c1+c2', 8], ['c3', 12], ['c1+c2', 5]] },
  { week: 4, name: 'Chân thuộc, thêm tay', goal: 'Thêm tay cho các chuỗi đã thuộc', focus: 'Rối thì bỏ tay, giữ chân', bpm: 118, learn: [], combos: [['c1+c2', 8], ['c2', 10], ['c3', 12]], arms: true },
  { week: 4, name: 'Buổi tốt nghiệp', goal: 'Tập đủ ba chuỗi trong một buổi', focus: 'Đúng sức, đều nhịp, vui', bpm: 118, learn: [], combos: [['c1', 12], ['c2', 12], ['c3', 12], ['c1+c2', 6]], arms: true },
  // Mức nâng cao: chỉ tập khi 12 buổi đầu đã thuộc
  { week: 5, name: 'Xoay nhẹ', goal: 'Thêm bước xoay, ghép với qua bục', focus: 'Nhấc bàn chân rồi mới xoay', bpm: 114, learn: ['over', 'turn'], combos: [['a1', 10]], drill: true },
  { week: 5, name: 'Đường chữ L', goal: 'Thêm bước chữ L', focus: 'Về giữa bục rồi mới lên', bpm: 116, learn: ['lshape'], combos: [['a2', 10]], drill: true },
  { week: 5, name: 'Chùng và dọc bục', goal: 'Thêm chùng chân và bước dọc bục', focus: 'Gối không quá mũi chân', bpm: 114, learn: ['lunge', 'straddle'], combos: [['a3', 10]], drill: true },
  { week: 5, name: 'Thử thách nâng cao', goal: 'Tập đủ ba chuỗi nâng cao', focus: 'Mệt thì quay về bản dễ', bpm: 118, learn: [], combos: [['a1', 10], ['a2', 8], ['a3', 8]], arms: true }
];

// Nhóm cơ: tên, và cơ chính / cơ hỗ trợ của từng động tác.
const MUS = { quad: 'Đùi trước', glute: 'Mông', ham: 'Đùi sau', calf: 'Bắp chân', hip: 'Gập hông', abd: 'Mông bên', core: 'Bụng và lưng', sho: 'Vai', chest: 'Ngực', bi: 'Tay trước', tri: 'Tay sau' };
const WORK = {
  march: [['hip', 'calf'], ['core']], change: [['hip', 'calf'], ['core']], touch: [['abd'], ['quad', 'calf']], tap: [['hip'], ['quad', 'core']],
  basic: [['quad', 'glute'], ['calf', 'ham']], vstep: [['quad', 'glute', 'abd'], ['calf']], knee: [['quad', 'glute', 'hip'], ['core']],
  curl: [['quad', 'glute', 'ham'], ['calf']], repeat: [['quad', 'glute', 'hip'], ['core']], over: [['quad', 'glute', 'abd'], ['calf']],
  turn: [['quad', 'glute', 'abd'], ['calf', 'core']], lshape: [['quad', 'glute', 'hip'], ['abd', 'core']], lunge: [['quad', 'glute'], ['ham', 'calf', 'core']], straddle: [['quad', 'glute', 'abd'], ['calf']],
  calf: [['calf'], []], quad: [['quad'], ['hip']], ham: [['ham'], ['calf']], glute: [['glute'], []], chest: [['chest', 'sho'], []], fold: [['ham'], ['calf']], side: [['core'], []]
};
// Tác dụng của từng bài, giải thích trước khi tập.
const BENEFIT = {
  march: 'làm nóng khớp háng, gối, cổ chân và nâng dần nhịp tim', touch: 'giúp hông vững khi bước ngang và giữ thăng bằng', tap: 'tập giữ thăng bằng trên một chân và làm quen độ cao bục',
  basic: 'giúp chân và mông khoẻ hơn, leo cầu thang, đứng lên ngồi xuống nhẹ nhàng hơn', vstep: 'giúp chân và mông khoẻ, hông vững khi bước mở rộng', knee: 'tăng sức mông và đùi, tập giữ thăng bằng trên một chân',
  curl: 'làm khoẻ đùi sau và mông, giúp gối được đỡ tốt hơn', repeat: 'tăng sức bền cho chân trụ, mông và cơ giữ thân', over: 'tập phối hợp, đổi hướng và sức bền chân',
  turn: 'tập phối hợp và đổi hướng có kiểm soát', lshape: 'tập trí nhớ chuỗi bước, phối hợp và thăng bằng', lunge: 'tăng sức đùi và mông từng bên chân', straddle: 'làm khoẻ mông bên và đùi, tập đặt chân chính xác',
  calf: 'thả lỏng bắp chân sau khi bước nhiều, cổ chân đỡ căng', quad: 'thả lỏng mặt trước đùi, giảm căng quanh gối', ham: 'thả lỏng đùi sau, lưng dưới đỡ căng', glute: 'thả lỏng mông và hông', chest: 'mở ngực và vai, giúp đứng thẳng người hơn', fold: 'thả lỏng đùi sau và lưng', side: 'thả lỏng lườn và vai'
};
function musWhy(id) {
  const w = WORK[id]; if (!w) return ''; const n = a => a.map(m => MUS[m].toLowerCase()).join(', ');
  return `Tác động chính vào ${n(w[0])}${w[1].length ? `, hỗ trợ ${n(w[1])}` : ''}. Tác dụng: ${BENEFIT[id]}.`;
}
// Cơ làm việc trong lúc đi tới nhịp b. Khoá = cơ + bên (R, L); cơ thân không có bên.
function muscles(b, prevUp, pose) {
  if (!b) { const n = (pose || '').replace(/[RL]$/, ''), k = (pose || '').slice(-1), o = {}; if (WORK[n] && n !== 'chest') { WORK[n][0].forEach(m => o[m + k] = 1); WORK[n][1].forEach(m => o[m + k] = .5); } if (n === 'chest') Object.assign(o, { chest: 1, shoR: .8, shoL: .8 }); if (n === 'fold') Object.assign(o, { hamR: 1, hamL: 1, calfR: .5, calfL: .5 }); if (n === 'side') Object.assign(o, { core: 1 }); return o; }
  const f = b.f, s = f === 'R' ? 'L' : 'R', o = {}, w = b.lab, step = ['basic', 'vstep', 'knee', 'curl', 'repeat', 'over', 'turn', 'lunge', 'straddle'].includes(b.id) || b.id === 'lshape' && b.i > 3;
  if (b.k === 'k') Object.assign(o, { ['hip' + f]: 1, ['quad' + s]: .8, ['glute' + s]: .9, core: .7 });
  else if (b.k === 'c') Object.assign(o, { ['ham' + f]: 1, ['quad' + s]: .8, ['glute' + s]: .8, ['calf' + s]: .5 });
  else if (step && w.startsWith('lên')) prevUp ? Object.assign(o, { ['quad' + s]: 1, ['glute' + s]: 1, ['calf' + s]: .5, ['ham' + s]: .45 }) : Object.assign(o, { ['calf' + s]: .8, ['quad' + f]: .7, ['glute' + f]: .6 });
  else if (step) prevUp ? Object.assign(o, { ['quad' + s]: 1, ['glute' + s]: .7, ['calf' + f]: .5 }) : Object.assign(o, { ['quad' + s]: .5, ['calf' + s]: .5 });
  else if (b.id === 'touch' || b.id === 'lshape') Object.assign(o, { ['abd' + (b.k === 'd' ? f : s)]: 1, ['abd' + (b.k === 'd' ? s : f)]: .6, ['quad' + (b.k === 'd' ? f : s)]: .5, ['calf' + s]: .5 });
  else if (b.id === 'tap') Object.assign(o, { ['hip' + f]: b.k === 't' ? 1 : .4, ['quad' + s]: .5, core: .5 });
  else Object.assign(o, { ['hip' + f]: .8, ['calf' + s]: .7, core: .4 });
  if (step && ['vstep', 'over', 'turn', 'straddle'].includes(b.id)) { o['abd' + f] = .8; o['abd' + s] = .5; }
  return o;
}
const sizeOf = id => MOVES[id].steps.length;
// Trải danh sách động tác thành từng nhịp, tự tính chân dẫn.
function expand(ids, lead = 'R') {
  const out = [];
  for (const id of ids) {
    const m = MOVES[id], L = lead === 'L';
    m.steps.forEach((s, i) => out.push({ ...s, id, i, n: m.steps.length, lead, f: L ? (s.f === 'R' ? 'L' : 'R') : s.f, x: L ? -s.x : s.x, yaw: (L ? -1 : 1) * (s.yaw || 0), ty: (L ? -1 : 1) * (s.ty || 0) }));
    if (m.flip) lead = L ? 'R' : 'L';
  }
  return { beats: out, lead };
}
const rep = (a, n) => Array.from({ length: n }, () => a).flat();
function seg(phase, title, ids, bpm, o = {}) {
  const e = expand(ids);
  if (e.lead !== 'R') throw Error('Đoạn chưa trả lại chân dẫn: ' + title);
  return { kind: 'beat', phase, title, beats: e.beats, count: e.beats.length, bpm, ...o };
}
const hold = (phase, title, secs, o = {}) => ({ kind: 'hold', phase, title, count: secs, bpm: 60, ...o });
const comboIds = key => key.split('+').flatMap(k => COMBOS[k].blocks.flat());
const comboName = key => key.includes('+') ? 'Nối chuỗi 1 và 2' : COMBOS[key].name;
const pattern = id => MOVES[id].flip ? rep([id], sizeOf(id) === 8 ? 4 : 8) : [...rep([id], 4), 'change', ...rep([id], 4), 'change'];

// Phần chuyển trước mỗi động tác: huấn luyện viên làm mẫu và hướng dẫn, người tập vào vị trí, đếm ngược rồi mới tập.
const lower = s => s[0].toLowerCase() + s.slice(1);
const speech = s => s.split(/\s+/).length / 3.4 + 1.6; // giây cần để đọc xong
function blocksOf(g) { // các cụm sẽ tập, theo thứ tự, để người tập biết trước
  const out = []; let last = '';
  for (let k = 0; k < g.beats.length; k += g.beats[k].n) { const b = g.beats[k]; if (g.combo && k >= (g.combo.includes('+') ? 64 : 32)) break; if (b.id === last) out[out.length - 1].n++; else out.push({ id: b.id, n: 1, k }); last = b.id; }
  if (!g.combo) { const seen = new Set(); return out.filter(b => !seen.has(b.id) && seen.add(b.id)); } return out;
}
function withGuides(t) {
  const out = [], seen = new Set(); let prev = null, lead = 'R';
  for (const g of t) {
    if (g.stretch) {
      const left = g.pose.endsWith('L');
      const why = left ? '' : musWhy(g.pose.replace(/[RL]$/, ''));
      out.push({ ...g, count: left ? 7 : Math.max(9, Math.ceil(speech(`${g.say} ${why}`))), guide: true, why, say: left ? `Đổi bên. ${g.title}.` : `${g.say} ${why}` }); out.push({ ...g, say: 'Giữ yên, thở đều.' }); continue;
    }
    if (g.kind !== 'beat') { out.push(g); prev = null; continue; }
    const same = prev && prev.phase === g.phase && prev.title === g.title;
    if (!same) {
      const bl = blocksOf(g), one = bl.length === 1 || !g.combo && g.phase === 'Học động tác', id = bl[0].id, m = MOVES[id], known = seen.has(g.combo || (one ? id : g.title));
      let ids, tip, say; lead = 'R';
      if (one) { tip = known ? `${m.tip}.` : `${m.how} ${m.tip}.`; say = known ? `${m.name}. ${m.tip}.` : `${m.name}. ${m.how} ${m.tip}.`; ids = [id]; }
      else { const names = bl.map(b => lower(MOVES[b.id].name)); tip = known ? 'Chuỗi này bạn đã tập. Nhìn lại thứ tự rồi vào nhịp.' : 'Nhìn thứ tự các cụm. Huấn luyện viên làm mẫu một lượt.'; say = known ? `${g.title}, như lần trước.` : `${g.title}. ${names.join(', rồi ')}.`; ids = g.combo ? comboIds(g.combo) : bl.flatMap(b => rep([b.id], sizeOf(b.id) === 8 ? 1 : 2)); }
      // động tác mới: nói rõ tác động vào cơ nào và để làm gì trước khi tập
      const fresh = [...new Set(bl.map(b => b.id))].filter(i => WORK[i] && !seen.has('mus:' + i) && i !== 'change' && (one || i !== 'march'));
      const why = one ? (fresh.length ? musWhy(id) : '') : ''; if (why) { say = `${m.name}. ${why} ${known ? '' : m.how + ' '}${m.tip}.`; seen.add('mus:' + id); }
      const bpm = one ? 84 : 100, size = expand(ids).beats.length, need = Math.max(speech(say), known ? 6 : 9) * bpm / 60;
      const all = expand(one ? rep(ids, Math.ceil(need / size)) : ids), cut = one ? why ? 48 : 32 : known ? 16 : 32; let beats = all.beats; lead = all.lead;
      if (beats.length > cut) { lead = beats[cut].lead; beats = beats.slice(0, cut); }
      out.push({ kind: 'beat', phase: g.phase, title: g.title, beats, count: beats.length, bpm, watch: true, guide: true, blocks: one ? null : bl, arms: g.arms, tip, say, why, talk: speech(say) });
      bl.forEach(b => seen.add(b.id)); seen.add(g.combo || g.title);
    }
    const first = g.beats[0], w = g.slow || same ? g.say : first.lead === 'L' && MOVES[first.id].sayL || MOVES[first.id].say;
    out.push({ kind: 'beat', phase: g.phase, title: g.title, beats: expand(lead === 'L' ? ['march', 'change'] : ['march', 'march'], lead).beats, count: 8, bpm: g.bpm, ready: true, say: `Chuẩn bị. ${w}`, go: MOVES[first.id].name });
    out.push(g); prev = g; lead = 'R';
  }
  return out;
}

function buildSession(s) {
  let t = [];
  t.push(hold('Chuẩn bị', 'Đứng sát sau bục', 8, { pose: 'stand', tip: 'Hai chân rộng bằng hông, giày bám sàn', say: `${s.name}. Hôm nay nhớ một điều: ${s.focus.toLowerCase()}.` }));
  t.push(seg('Khởi động', 'Đi tại chỗ', rep(['march'], 12), 100));
  t.push(seg('Khởi động', 'Bước chạm ngang', rep(['touch'], 16), 100));
  t.push(seg('Khởi động', 'Chạm bục nhẹ', rep(['tap'], 12), 100));
  t.push(seg('Khởi động', 'Đi, chạm ngang, chạm bục', rep(['march', 'touch', 'tap', 'tap'], 4), 104));
  for (const id of s.learn) {
    const m = MOVES[id];
    t.push(seg('Học động tác', m.name, pattern(id), 88, { slow: true, tip: m.tip, say: 'Giờ làm cùng, thật chậm.' }));
    t.push(seg('Học động tác', m.name, pattern(id), s.bpm, { tip: m.tip, say: 'Vào đúng nhịp.' }));
  }
  if (s.learn.length) t.push(hold('Nghỉ', 'Uống ngụm nước', 25, { pose: 'stand', tip: 'Đi lại nhẹ, thở đều', say: 'Nghỉ một chút, uống ngụm nước.' }));
  s.combos.forEach(([key, rounds], n) => {
    if (n) t.push(hold('Nghỉ', 'Uống ngụm nước', 40, { pose: 'stand', tip: 'Đi lại nhẹ, thở đều', say: 'Nghỉ một chút, uống ngụm nước.' }));
    const name = comboName(key);
    if (s.drill && !n) {
      const b = COMBOS[key].blocks;
      t.push(seg('Ghép chuỗi', 'Cụm A và B', rep([...b[0], ...b[1]], 4), s.bpm, { say: 'Ghép cụm A với cụm B.' }));
      t.push(seg('Ghép chuỗi', 'Cụm C và D', rep([...b[2], ...b[3]], 4), s.bpm, { say: 'Giờ tới cụm C và D, có đổi chân dẫn.' }));
    }
    t.push(seg('Tập chuỗi', name, rep(comboIds(key), rounds), s.bpm, { combo: key, arms: !!s.arms, say: s.arms ? `${name}. Thêm tay nếu chân đã thuộc.` : `${name}.` }));
  });
  t.push(seg('Hạ nhịp', 'Bước chạm ngang nhẹ', rep(['touch'], 20), 96, { tip: 'Bước nhỏ lại, thở ra dài', say: 'Hạ nhịp, bước nhỏ lại.' }));
  t.push(seg('Hạ nhịp', 'Đi tại chỗ', rep(['march'], 20), 88, { tip: 'Hít vào bằng mũi, thở ra bằng miệng' }));
  for (const [pose, name, tip] of STRETCH) t.push(hold('Giãn cơ', name, 20, { pose, tip, stretch: true, say: `${name}. ${tip}` }));
  return withGuides(t);
}
const segSecs = g => g.count * 60 / g.bpm;
const minutes = t => Math.round(t.reduce((a, g) => a + segSecs(g), 0) / 60);
if (typeof module !== 'undefined') module.exports = { musWhy, BENEFIT, MOVES, LIB, LIB2, COMBOS, SESSIONS, buildSession, expand, minutes, comboIds, segSecs, muscles, WORK, MUS };
