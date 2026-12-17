export type FruitClass =
  | 'freshapples'
  | 'freshbanana'
  | 'freshoranges'
  | 'rottenapples'
  | 'rottenbanana'
  | 'rottenoranges';

export interface FruitClassMeta {
  id: FruitClass;
  labelVi: string;
  shortLabelVi: string;
  fruitVi: 'Táo' | 'Chuối' | 'Cam';
  status: 'fresh' | 'rotten';
  verdictTitle: string;
  summary: string;
  tips: string[];
}

export const FRUIT_META: Record<FruitClass, FruitClassMeta> = {
  freshapples: {
    id: 'freshapples',
    labelVi: 'Táo tươi',
    shortLabelVi: 'Táo tươi',
    fruitVi: 'Táo',
    status: 'fresh',
    verdictTitle: 'Đạt chuẩn độ tươi',
    summary:
      'Bề mặt vỏ căng, sắc độ đồng đều, chưa ghi nhận vết thâm nhũn hay đốm úng quanh cuống.',
    tips: [
      'Cất ngăn mát ở 2–4°C và tách riêng khỏi chuối để tránh khí ethylene làm táo nhanh bở.',
      'Rửa sát lúc ăn; giữ lớp sáp tự nhiên trên vỏ giúp táo giữ giòn thêm 5–7 ngày.',
    ],
  },
  freshbanana: {
    id: 'freshbanana',
    labelVi: 'Chuối tươi',
    shortLabelVi: 'Chuối tươi',
    fruitVi: 'Chuối',
    status: 'fresh',
    verdictTitle: 'Đạt chuẩn độ tươi',
    summary:
      'Vỏ sáng màu, không có mảng dập đen lan rộng hoặc rỉ nước tại phần đầu nải.',
    tips: [
      'Treo nải ở nơi thoáng mát (18–22°C), tránh đặt trực tiếp lên mặt bàn lạnh.',
      'Quấn màng bọc thực phẩm quanh cuống chung để làm chậm quá trình chín thêm 2–3 ngày.',
    ],
  },
  freshoranges: {
    id: 'freshoranges',
    labelVi: 'Cam tươi',
    shortLabelVi: 'Cam tươi',
    fruitVi: 'Cam',
    status: 'fresh',
    verdictTitle: 'Đạt chuẩn độ tươi',
    summary:
      'Vỏ có độ bóng nhẹ, túi tinh dầu rõ nét, chưa xuất hiện vùng mềm nhũn hay bào tử mốc.',
    tips: [
      'Ưu tiên rổ thoáng khí ở nhiệt độ phòng nếu dùng trong 3 ngày, hoặc ngăn mát 4–7°C nếu trữ lâu hơn.',
      'Không xếp chồng quá nặng để tránh dập vỏ và lên men ở quả nằm dưới.',
    ],
  },
  rottenapples: {
    id: 'rottenapples',
    labelVi: 'Táo có dấu hiệu hỏng',
    shortLabelVi: 'Táo hỏng',
    fruitVi: 'Táo',
    status: 'rotten',
    verdictTitle: 'Nên loại khỏi giỏ',
    summary:
      'Phát hiện vùng sẫm màu, nhăn vỏ hoặc vết dập có khả năng đã thâm sâu vào phần thịt quả.',
    tips: [
      'Kiểm tra kỹ vùng quanh cuống và đáy quả dưới ánh sáng tự nhiên trước khi quyết định mua.',
      'Không đặt chung với táo lành trong túi kín vì nấm mốc lây lan rất nhanh qua vết xước nhỏ.',
    ],
  },
  rottenbanana: {
    id: 'rottenbanana',
    labelVi: 'Chuối quá chín / hỏng',
    shortLabelVi: 'Chuối hỏng',
    fruitVi: 'Chuối',
    status: 'rotten',
    verdictTitle: 'Nên loại khỏi giỏ',
    summary:
      'Vỏ xuất hiện mảng đen đậm hoặc dấu hiệu nhũn nước đặc trưng của chuối quá lứa bảo quản.',
    tips: [
      'Nếu chỉ bị chấm đồi mồi nhỏ trên vỏ cứng, vẫn có thể dùng làm bánh ngay trong ngày.',
      'Loại bỏ ngay nếu đầu cuống có mùi chua lên men, rỉ dịch hoặc ruồi giấm bám quanh.',
    ],
  },
  rottenoranges: {
    id: 'rottenoranges',
    labelVi: 'Cam hư hỏng / nấm mốc',
    shortLabelVi: 'Cam hỏng',
    fruitVi: 'Cam',
    status: 'rotten',
    verdictTitle: 'Nên loại khỏi giỏ',
    summary:
      'Bề mặt có vùng mất màu, nhũn vỏ hoặc dấu hiệu mốc trắng/xanh thường gặp ở cam bảo quản ẩm.',
    tips: [
      'Tuyệt đối không gọt bỏ phần mốc để ăn phần còn lại vì sợi nấm có thể đã thấm sâu vào múi.',
      'Kiểm tra các quả bên cạnh trong cùng lô túi lưới nếu thấy một quả bị mềm bất thường.',
    ],
  },
};

export interface FieldNoteEntry {
  fruit: 'Táo' | 'Chuối' | 'Cam';
  latin: string;
  keyCheck: string;
  goodSign: string;
  avoidSign: string;
  storageNote: string;
}

export const FIELD_NOTES: FieldNoteEntry[] = [
  {
    fruit: 'Táo',
    latin: 'Malus domestica',
    keyCheck: 'Ấn nhẹ gần hõm cuống và soi độ căng của vỏ.',
    goodSign: 'Cầm chắc tay, vỏ khô ráo, có mùi thơm thanh nhẹ tại cuống.',
    avoidSign: 'Vỏ nhăn li ti do mất nước hoặc có vết thâm lõm mềm dưới ngón tay.',
    storageNote: 'Ngăn mát 2–4°C, tách khỏi chuối và cà chua.',
  },
  {
    fruit: 'Chuối',
    latin: 'Musa acuminata',
    keyCheck: 'Quan sát cổ cuống và gân dọc thân quả.',
    goodSign: 'Cuống còn cứng, màu vàng đều hoặc hơi xanh ở đầu, thân đầy đặn.',
    avoidSign: 'Cuống nứt thâm đen, vỏ có mảng ướt sẫm màu hoặc bóp thấy rỗng.',
    storageNote: 'Treo thoáng 18–22°C; chỉ cho vào tủ lạnh khi đã chín vừa ý.',
  },
  {
    fruit: 'Cam',
    latin: 'Citrus sinensis',
    keyCheck: 'So sánh trọng lượng quả với kích thước thực tế.',
    goodSign: 'Quả nặng tay, vỏ mỏng vừa, đáy quả hơi ngả vàng đều, tinh dầu rõ.',
    avoidSign: 'Nhẹ xốp, vỏ phồng tách khỏi múi hoặc có đốm mềm trắng xanh.',
    storageNote: 'Để rổ thoáng 3 ngày hoặc ngăn mát 4–7°C trong túi lưới hở.',
  },
];
