/**
 * 폴리랜드에 사는 주민. 자리, 모습, 말을 모두 여기서 정한다.
 * id는 친밀도와 심부름 기록에 남으므로 공개한 뒤에는 바꾸지 않는다.
 */
export const GIFTS = { flower: "들꽃 한 줌", donut: "설탕 도넛", coffee: "따뜻한 커피", fish: "생선구이", book: "이야기책" } as const;
export type GiftId = keyof typeof GIFTS;
export const isGift = (id: string): id is GiftId => Object.hasOwn(GIFTS, id);

export interface Resident {
  id: string;
  name: string;
  role: string;
  /** 서 있는 곳. 두 곳 이상이면 그 사이를 거닌다. */
  path: readonly (readonly [x: number, z: number])[];
  /** 입은 아이템. "#"은 머리색, "skin:"과 "eyes:"는 살색과 눈 색이다. */
  look: readonly string[];
  hello: string;
  /** 이야기하기를 누를 때마다 차례로 들려준다. */
  lines: readonly string[];
  /** 아는 사이, 친한 사이, 단짝이 되면 하나씩 더 들려준다. */
  secrets: readonly [string, string, string];
  /** 가까이 가면 혼잣말로 떠오르는 말 */
  murmurs: readonly string[];
  likes: GiftId;
  /** 심부름으로 맡기는 물건 */
  parcel: string;
  play?: "rps" | "fortune";
  link?: { href: string; label: string };
}

const TAN = "skin:#d99a62", DEEP = "skin:#a86a42", PALE = "skin:#f9dcc0";

export const RESIDENTS: readonly Resident[] = [
  // ---- 광장 ----
  {
    id: "guide", name: "가람", role: "광장 안내원", path: [[2.4, 3.3]], look: ["hair.ponytail", "#8a4f3a", "face.bright", "outfit.patrol-skirt", "hat.patrol", "shoes.boots", "eyes:#4f8f6a"],
    hello: "어서 오세요! 길을 잃으면 저를 찾아오세요.",
    lines: ["오른쪽 위의 지도를 누르면 아홉 지역 어디든 바로 갈 수 있어요.", "이름 옆에 느낌표가 뜬 주민은 부탁이 있는 거예요. 하루에 세 번까지 들어줄 수 있어요.", "좋아하는 선물을 주면 훨씬 빨리 친해진답니다. 무엇을 좋아하는지는 이야기 속에 있어요."],
    secrets: ["사실 저도 첫날에는 분수를 세 바퀴나 돌았어요.", "안내 지도의 그림은 제가 그렸어요. 호수 모양이 조금 찌그러졌죠?", "이 광장이 떠들썩한 게 좋아요. 당신이 온 뒤로 더 그래요."],
    murmurs: ["지도는 오른쪽 위예요!", "오늘도 좋은 하루!"], likes: "flower", parcel: "새로 그린 안내 지도", link: { href: "/missions", label: "오늘의 미션 보기" },
  },
  {
    id: "tea-house", name: "봄이", role: "찻집 주인", path: [[-4.7, 2]], look: ["hair.bob-wheat", "#d5a45a", "face.calm", "outfit.tea-dress", "shoes.boots", "eyes:#5fa85a"],
    hello: "차 한 잔 하고 가요. 물이 막 끓었어요.",
    lines: ["오늘은 국화차예요. 향이 분수 건너편까지 간대요.", "떠돌이 상인이 좋은 찻잎을 구해 왔어요. 값은 좀 비쌌지만요.", "차를 마실 때는 책이 있어야 해요. 요즘 읽을 이야기책이 떨어졌네요."],
    secrets: ["찻집 이름을 아직 못 지었어요. 벌써 3년째예요.", "서장님은 쓴 차를 못 드세요. 몰래 꿀을 넣어 드리죠.", "당신 자리는 늘 비워 둘게요. 창가 두 번째 의자예요."],
    murmurs: ["국화차가 잘 우러났네.", "찻잎이 얼마 안 남았어."], likes: "book", parcel: "국화차 한 봉지",
  },
  {
    id: "peddler", name: "도윤", role: "떠돌이 상인", path: [[6.4, 2.3]], look: ["hair.low-tail", "#3a3b5c", "face.calm", "outfit.merchant", "glasses.round", "shoes.boots", "eyes:#b0703a", TAN],
    hello: "구경은 공짜, 만지는 것도 공짜! 사는 것만 돈이죠.",
    lines: ["상자 가게는 광장 오른쪽 길가에 있어요. 거기 물건은 저도 탐나더군요.", "먼 바다 마을에서는 생선구이로 물건값을 치러요. 저도 좋아하고요.", "장사는 발로 하는 겁니다. 신발부터 좋은 걸 사세요."],
    secrets: ["이 안경은 도수가 없어요. 똑똑해 보이려고 쓴 거죠.", "원래는 하루만 묵고 떠날 생각이었어요. 그게 작년 봄이네요.", "짐을 풀었어요. 이제 떠돌이라고 부르지 말아 주세요."],
    murmurs: ["싸다 싸!", "이건 정말 귀한 건데."], likes: "fish", parcel: "먼 나라의 향신료", link: { href: "/shop", label: "상점 구경하기" },
  },
  {
    id: "chief", name: "태산", role: "폴리랜드 서장", path: [[-2.4, 1.5], [3.2, 1.5]], look: ["hair.slick", "#8d8f9c", "face.sharp", "outfit.chief", "accessory.gold-badge", "shoes.lace-boots", "eyes:#5a5f78"],
    hello: "음, 순찰 중 이상 없나?",
    lines: ["경찰의 기본은 걷는 것이다. 하루에 광장을 백 번은 돈다.", "도박장은 적당히 하도록. 내 부하를 내가 잡아들이고 싶지는 않다.", "서류가 산더미다. 커피가 없으면 못 버틴다."],
    secrets: ["사실 도넛보다 커피다. 다들 반대로 알고 있더군.", "젊을 때는 나도 달리기 하나는 폴리랜드 으뜸이었다.", "언젠가 이 자리를 물려줄 사람을 찾고 있다. 자네를 눈여겨보고 있지."],
    murmurs: ["이상 무!", "오늘도 평화롭군."], likes: "coffee", parcel: "결재가 끝난 서류", play: "rps",
  },
  {
    id: "cat-kid", name: "소리", role: "고양이를 찾는 아이", path: [[10.4, 1.4], [16.4, 1.2]], look: ["hair.buns", "#5a3a34", "face.shy", "outfit.knit", "hat.cat-ears", "accessory.cat", "shoes.canvas", "eyes:#7a5a3a"],
    hello: "혹시 우리 고양이 못 봤어요? 어, 발밑에 있었네!",
    lines: ["얘 이름은 순찰이예요. 매일 밤 마을을 한 바퀴 돌거든요.", "순찰이는 생선구이 냄새라면 호숫가까지도 달려가요.", "가위바위보 할래요? 저 진짜 잘해요!"],
    secrets: ["순찰이가 저한테만 배를 보여 줘요.", "비밀인데요, 도감 서고 지붕에 새끼 고양이가 세 마리 있어요.", "제일 작은 아이한테 이름을 지어 줬어요. 당신 이름이랑 비슷해요!"],
    murmurs: ["야옹아, 기다려!", "순찰아, 어디 가?"], likes: "fish", parcel: "고양이 털로 짠 방울", play: "rps",
  },
  // ---- 서재 거리 ----
  {
    id: "librarian", name: "서현", role: "도감 사서", path: [[-34.6, -1.8]], look: ["hair.half-up", "#4a3f5c", "face.calm", "outfit.scholar", "glasses.round", "shoes.ribbon", "eyes:#6a5a9a"],
    hello: "쉿. 책들이 이제 막 잠들었어요.",
    lines: ["도감에 빈칸이 있으면 저도 잠이 안 와요. 꼭 채워 주세요.", "스도쿠는 빈칸이 적은 줄부터 보면 풀려요.", "창가에 들꽃을 꽂아 두면 책에서 봄 냄새가 나요."],
    secrets: ["반납이 가장 늦은 사람은 서장님이에요. 7년째예요.", "저는 책을 끝까지 안 읽어요. 끝나는 게 싫어서요.", "당신 이야기를 책으로 쓰고 있어요. 마지막 장은 비워 뒀고요."],
    murmurs: ["여기 한 권이 비네.", "쉿."], likes: "flower", parcel: "연체된 책 한 권", link: { href: "/collection", label: "도감 보러 가기" },
  },
  {
    id: "novelist", name: "이안", role: "마감에 쫓기는 소설가", path: [[-30, 2.7], [-25.6, 2.2]], look: ["hair.messy", "#2f2c3c", "face.sleepy", "outfit.detective", "accessory.scarf", "shoes.canvas", PALE],
    hello: "말 걸지 마세요. 아니, 걸어 주세요. 쓰기 싫어요.",
    lines: ["범인은 정했는데 사건을 못 정했어요.", "커피가 떨어지면 주인공도 같이 쓰러져요. 제 소설은 그래요.", "타자가 빨라지면 글도 빨리 나올까요? 옆 건물에서 연습해 봤는데 아니더군요."],
    secrets: ["편집자는 제가 병원에 있는 줄 알아요.", "첫 책은 네 권 팔렸어요. 세 권은 어머니가 사셨고요.", "나머지 한 권을 산 사람을 찾았어요. 당신 뒤에 있는 사서예요."],
    murmurs: ["마감이 내일이라니.", "범인은 역시 집사인가."], likes: "coffee", parcel: "아직 덜 마른 원고", link: { href: "/arcade/typing", label: "타자 연습하러 가기" },
  },
  {
    id: "wizard", name: "노아", role: "수를 읽는 마법사", path: [[-39.6, 0.4]], look: ["hair.silver-long", "face.odd-eyes", "outfit.archmage", "hat.witch", "hand.moon-staff", "shoes.boots", PALE],
    hello: "그대가 떠올린 수는 7이로군. 아니라고? 흠.",
    lines: ["마법의 절반은 계산이고, 나머지 절반은 우기는 것이지.", "숫자 맞히기는 가운데부터 묻는 것이 정석이다.", "단것을 먹어야 주문이 돈다네. 도넛의 구멍에는 마력이 있지."],
    secrets: ["이 지팡이는 사실 등긁이로도 쓴다.", "내 나이는 300살이 아니라 스물아홉이다. 모자 때문에 다들 속더군.", "진짜 마법을 하나 보여 주지. 그대가 내 친구가 되었네."],
    murmurs: ["둘에 셋을 더하면… 흠.", "별자리가 심상치 않군."], likes: "donut", parcel: "봉인된 두루마리", play: "fortune", link: { href: "/arcade/number-guess", label: "숫자 맞히러 가기" },
  },
  {
    id: "student", name: "하랑", role: "시험을 앞둔 학생", path: [[-29, -1.7]], look: ["hair.bowl", "#6a4a32", "face.sleepy", "outfit.town", "accessory.satchel", "shoes.canvas"],
    hello: "시험이 언제냐고요? 어제였어요.",
    lines: ["책을 베고 자면 내용이 머리로 스며든대요.", "기억력 카드는 짝을 찾는 게 아니라 위치를 외우는 거예요. 저는 둘 다 못해요.", "공부하다 먹는 도넛이 세상에서 제일 맛있어요."],
    secrets: ["경찰 시험을 보고 싶어요. 아직 아무한테도 말 못 했어요.", "체력 시험은 붙었어요! 필기가 문제죠.", "합격했어요! 제일 먼저 알려 주고 싶었어요."],
    murmurs: ["외웠는데 까먹었다.", "졸리다…"], likes: "donut", parcel: "빽빽한 요점 정리", play: "rps",
  },
  // ---- 호숫가 ----
  {
    id: "angler", name: "만수", role: "40년 낚시꾼", path: [[30.3, -5.3]], look: ["hair.crop", "#a8a29a", "face.calm", "outfit.raincoat", "hat.straw", "shoes.rain", TAN],
    hello: "쉿, 찌가 움직였어. 아, 자네 발소리였군.",
    lines: ["낚시는 기다리는 게 아니야. 물고기와 눈치 싸움을 하는 거지.", "찌가 쑥 들어갈 때까지 참아. 톡톡 칠 때 당기면 놓친다네.", "새벽 물가는 추워. 커피 한 모금이면 버틸 만하지."],
    secrets: ["내가 놓친 놈은 이만했어. 아니, 이만했나.", "사실 생선은 비려서 못 먹어. 잡으면 다 놓아준다네.", "이 자리는 아버지 자리였어. 언젠가 자네가 앉아도 좋아."],
    murmurs: ["조금만 더…", "오늘은 물때가 좋구먼."], likes: "coffee", parcel: "반짝이는 미끼 통", link: { href: "/arcade/fishing", label: "낚시하러 가기" },
  },
  {
    id: "captain", name: "해솔", role: "배를 잃은 선장", path: [[33.6, -1.8]], look: ["hair.warrior-tail", "#7a3a2e", "face.wink", "outfit.corsair", "hat.captain", "glasses.eye-patch", "shoes.lace-boots", TAN],
    hello: "어이, 선원! 갑판… 아니, 모래밭 청소는 끝났나?",
    lines: ["내 배는 저 호수 밑에 있다. 깊이는 무릎까지였지.", "바다 사나이는 책을 읽는다. 배가 심심하거든.", "방울을 쏠 때는 벽에 튕겨라. 대포도 그렇게 쐈다."],
    secrets: ["안대 밑의 눈은 멀쩡하다. 멋있어서 쓴다.", "사실 뱃멀미가 심하다. 그래서 호수에 온 거다.", "새 배의 이름을 정했다. 네 이름을 따서 붙이마."],
    murmurs: ["돛을 올려라!", "육지는 영 흔들리지 않는군."], likes: "book", parcel: "보물 지도 반쪽", play: "rps", link: { href: "/arcade/bubble-shooter", label: "방울 쏘러 가기" },
  },
  {
    id: "singer", name: "미르", role: "물가의 노래꾼", path: [[40, 0.8]], look: ["hair.mermaid-braid", "face.starry-eyes", "outfit.mermaid", "accessory.jewel-necklace", "shoes.ballet", "eyes:#3f9a9a", PALE],
    hello: "방금 그 물소리, 들었어요? 라 음이었어요.",
    lines: ["호수는 저녁마다 다른 노래를 불러요. 저는 받아 적을 뿐이에요.", "무대에 설 때마다 들꽃을 한 송이씩 머리에 꽂아요.", "저를 보고 인어냐고 묻는 아이가 많아요. 대답은 안 해요."],
    secrets: ["수영은 못해요. 이건 정말 비밀이에요.", "첫 노래를 들어 준 관객은 오리 여섯 마리였어요.", "새 노래의 제목은 '나란히 걷는 저녁'이에요. 누구 이야기인지 알죠?"],
    murmurs: ["라, 라라…", "물결이 박자를 놓쳤네."], likes: "flower", parcel: "조개로 만든 악보",
  },
  {
    id: "jogger", name: "가온", role: "호수 달리기꾼", path: [[26, 1.9], [37.6, 2.4]], look: ["hair.undercut", "face.smile", "outfit.racer", "shoes.roller-skates", "hat.headphones", TAN],
    hello: "같이 뛸래요? 저는 지금 열두 바퀴째예요!",
    lines: ["숨이 차면 하늘을 봐요. 그럼 숨길이 열려요.", "무한 달리기 기록이요? 넘어지지만 않으면 되는데, 저는 늘 넘어져요.", "뛰고 나서 먹는 생선구이가 최고죠. 단백질이거든요!"],
    secrets: ["사실 바퀴 달린 신발이라 뛰는 건 아니에요.", "예전에는 많이 아팠어요. 그래서 달리는 게 이렇게 좋아요.", "내일은 당신 속도에 맞춰서 걸을게요. 그게 더 재미있어요."],
    murmurs: ["하나 둘, 하나 둘!", "한 바퀴만 더!"], likes: "fish", parcel: "땀에 젖지 않은 수건",
  },
  // ---- 옛 광산 ----
  {
    id: "foreman", name: "바우", role: "광부 반장", path: [[-47.8, 24.8]], look: ["hair.crop", "#3a2c28", "face.sharp", "outfit.scout", "hat.bandana", "accessory.lantern", "shoes.boots", DEEP],
    hello: "안전모는? 없으면 머리라도 단단히 해!",
    lines: ["지뢰는 숫자를 믿어. 감을 믿은 놈들은 다 날아갔어.", "모서리에 1이 보이면 거기가 지뢰야. 외워 둬.", "갱도에서 먹는 도넛은 금보다 귀해."],
    secrets: ["나는 어두운 데를 무서워해. 그래서 등불을 늘 켜 두지.", "30년 동안 금은 한 번도 못 봤어. 돌은 많이 봤지.", "금을 찾으면 반은 자네 거야. 반장 말은 법이야."],
    murmurs: ["거기, 발밑 조심!", "아직 덜 팠어."], likes: "donut", parcel: "묵직한 광석 자루", link: { href: "/arcade/minesweeper", label: "지뢰 찾으러 가기" },
  },
  {
    id: "jeweler", name: "비오", role: "보석 세공사", path: [[-41.8, 29.8]], look: ["hair.drill-tails", "#c9a0c8", "face.bright", "outfit.violet-traveler", "glasses.monocle", "accessory.jewel-necklace", "shoes.ribbon", "eyes:#8a4fa0"],
    hello: "움직이지 마세요. 방금 눈에서 빛이 났어요.",
    lines: ["좋은 돌은 스스로 빛나지 않아요. 깎는 사람을 기다리죠.", "2048의 큰 수도 보석과 같아요. 구석에 두고 키우세요.", "세공이 막히면 책을 읽어요. 옛 왕관 이야기가 도움이 되거든요."],
    secrets: ["가장 비싼 보석을 삼킨 적이 있어요. 이틀 뒤에 찾았어요.", "제 목걸이는 유리예요. 처음 만든 거라 못 바꿔요.", "당신을 닮은 돌을 찾았어요. 못생겼는데 자꾸 보게 돼요."],
    murmurs: ["조금만 더 깎으면…", "반짝, 반짝."], likes: "book", parcel: "손톱만 한 자수정", link: { href: "/arcade/2048", label: "2048 하러 가기" },
  },
  {
    id: "tinker", name: "태오", role: "태엽 장인", path: [[-49, 30.4], [-43.6, 31.6]], look: ["hair.spiky", "#b8793a", "face.smile", "outfit.baker", "main:#5a5148", "glasses.brass-goggles", "back.clockwork-wings", "shoes.lace-boots"],
    hello: "거기 나사 밟지 마세요! …아, 이미 밟았네요.",
    lines: ["이 날개로 날 수 있냐고요? 3초쯤이요. 떨어지는 시간까지 합쳐서요.", "블록 쌓기는 기계와 같아요. 빈틈이 하나면 전부 멈춰요.", "기름 냄새에 질리면 들꽃 향기가 그리워져요."],
    secrets: ["서장님의 시계는 제가 고쳤어요. 5분 빠르게 해 뒀죠. 지각을 안 하시게요.", "처음 만든 기계는 저절로 꺼지는 등불이었어요. 켜지지는 않았고요.", "당신 걸음 소리에 맞춰 태엽을 감았어요. 오면 종이 울려요."],
    murmurs: ["째깍, 째깍.", "나사가 하나 남네?"], likes: "flower", parcel: "똑딱거리는 상자", link: { href: "/arcade/block-stack", label: "블록 쌓으러 가기" },
  },
  {
    id: "ghost-hunter", name: "연두", role: "유령을 쫓는 탐험가", path: [[-51.4, 29.6]], look: ["hair.twin-braids", "#5a7a4a", "face.bright", "outfit.scout", "pet.ghost", "accessory.wind-scarf", "shoes.boots"],
    hello: "이 광산에는 유령이 있어요! 아직 못 봤지만요.",
    lines: ["뒤에 뭐가 있다고요? 에이, 놀리지 마세요.", "증거를 모으는 중이에요. 차가운 바람, 이상한 소리, 사라진 간식.", "밤새 지키려면 커피가 꼭 필요해요."],
    secrets: ["요즘 간식을 두 개씩 놓아둬요. 하나는 꼭 없어지거든요.", "유령이 나쁜 애는 아닌 것 같아요. 어제는 이불을 덮어 줬어요.", "사실 처음부터 알고 있었어요. 모르는 척하면 더 오래 있어 주니까요."],
    murmurs: ["방금 무슨 소리였지?", "유령아, 나와라!"], likes: "coffee", parcel: "수상한 발자국 사진", play: "rps",
  },
  // ---- 텃밭 들판 ----
  {
    id: "farmer", name: "두레", role: "텃밭 농부", path: [[-15, 24.8]], look: ["hair.short-chestnut", "face.smile", "outfit.forest", "hat.straw", "shoes.rain", TAN],
    hello: "흙 밟는 소리가 좋지요? 천천히 둘러봐요.",
    lines: ["두더지가 어제도 감자를 물고 갔어요. 고놈 참 귀엽게도 물고 가요.", "풀숲의 뱀은 순해요. 자기 꼬리만 안 물면 된답니다.", "비 오는 날에는 이야기책을 읽어요. 밭도 쉬어야지요."],
    secrets: ["허수아비한테 매일 인사해요. 가끔 대답을 하는 것 같아요.", "도시에서 회사를 다녔어요. 그때는 해 지는 걸 본 적이 없었죠.", "이 이랑은 당신 몫이에요. 봄에 같이 심어요."],
    murmurs: ["올해는 감자가 잘 됐네.", "비가 와야 할 텐데."], likes: "book", parcel: "갓 캔 감자 한 바구니", link: { href: "/arcade/whack-a-mole", label: "두더지 잡으러 가기" },
  },
  {
    id: "baker", name: "유진", role: "새벽 빵집 주인", path: [[-12.2, 30.6]], look: ["hair.side-tail", "#c98a4a", "face.smile", "outfit.baker", "hat.chef", "shoes.canvas"],
    hello: "방금 구운 냄새 나죠? 줄은 저쪽부터예요!",
    lines: ["풍차가 돌아야 밀가루가 나와요. 바람 없는 날은 저도 쉬어요.", "도넛은 하루에 백 개만 만들어요. 아흔 개는 경찰서로 가고요.", "빵 말고 생선구이가 먹고 싶을 때도 있어요. 정말로요."],
    secrets: ["제일 처음 구운 빵은 문을 괴는 데 썼어요.", "소금 대신 설탕을 넣은 날, 도넛이 태어났어요.", "당신 이름을 새긴 빵을 구웠어요. 아까워서 못 먹겠어요."],
    murmurs: ["빵 나왔어요!", "아, 오븐!"], likes: "fish", parcel: "갓 구운 빵 봉투",
  },
  {
    id: "beekeeper", name: "아라", role: "벌치는 소녀", path: [[-19.4, 29.8], [-14.6, 31]], look: ["hair.flowing", "#e3b45a", "face.shy", "outfit.petal-dress", "hat.flower-crown", "pet.butterflies", "shoes.ballet"],
    hello: "가만히 있으면 안 쏘아요. 저도 그래요.",
    lines: ["벌은 춤으로 말을 해요. 오른쪽으로 두 번 돌면 꽃밭이 있다는 뜻이에요.", "들꽃이 많은 해에는 꿀도 달아요. 한 줌만 있어도 벌들이 좋아해요.", "낯을 많이 가려요. 그래도 와 주면 좋아요."],
    secrets: ["벌한테 이름을 다 지어 줬어요. 지금은 이천사백 마리예요.", "사람보다 벌이 편했어요. 요즘은 조금 달라졌어요.", "첫 꿀은 가장 소중한 사람에게 주는 거래요. 자, 받아요."],
    murmurs: ["얘들아, 이쪽이야.", "붕붕…"], likes: "flower", parcel: "아카시아 꿀 한 병",
  },
  {
    id: "scarecrow", name: "허수", role: "허수아비라고 우기는 사람", path: [[-22.8, 28.2]], look: ["hair.lion", "#d8a850", "face.sleepy", "outfit.harlequin", "main:#8a6a3f", "hat.straw", "shoes.boots", TAN],
    hello: "……. (움직이지 않는다)",
    lines: ["……. 저는 허수아비예요. 말은 못 해요.", "……. 참새가 어깨에 앉으면 성공이에요.", "……. 도넛 냄새가 나면 조금 흔들릴 수도 있어요."],
    secrets: ["사실 숨바꼭질 중이에요. 작년부터요.", "술래가 저를 잊었나 봐요. 그래도 여기가 좋아졌어요.", "찾았다고 해 줘서 고마워요. 이제 당신이 숨을 차례예요."],
    murmurs: ["…….", "(눈을 깜빡인다)"], likes: "donut", parcel: "참새가 두고 간 깃털", play: "rps",
  },
  // ---- 놀이 정원 ----
  {
    id: "go-master", name: "묵향", role: "바둑 두는 어르신", path: [[11.9, 25.4]], look: ["hair.top-knot", "#c8c6c0", "face.calm", "outfit.hanbok-coat", "hat.gat", "hand.painted-fan", "shoes.boots"],
    hello: "허허, 한 수 두고 가시겠는가.",
    lines: ["오목은 막는 놀이가 아니라 두 곳을 한꺼번에 여는 놀이일세.", "급한 수일수록 차를 한 모금 마시고 두게.", "요즘은 커피도 좋더군. 젊은이들 덕에 배웠지."],
    secrets: ["지는 것도 재미있다는 걸 일흔에야 알았네.", "평생 무르기를 한 번 했네. 할멈에게 청혼할 때였지.", "자네와 둔 판은 모두 적어 두었네. 심심할 때 다시 본다네."],
    murmurs: ["허어, 묘수로다.", "장고 끝에 악수라."], likes: "coffee", parcel: "손때 묻은 바둑돌", link: { href: "/arcade/gomoku", label: "오목 두러 가기" },
  },
  {
    id: "gardener", name: "보라", role: "정원사", path: [[7.8, 29.8], [11.6, 30.4]], look: ["hair.crown-braid", "#7a5a8a", "face.smile", "outfit.green-mantle", "accessory.hip-flowers", "shoes.rain"],
    hello: "꽃길로만 걸어요. 아, 꽃을 밟으란 뜻은 아니고요!",
    lines: ["벚나무는 겨울에 가장 바빠요. 안에서 꽃을 접고 있거든요.", "잡초도 이름이 있어요. 저는 다 불러 줘요.", "정원에서 읽는 이야기책이 제일 재미있어요."],
    secrets: ["제일 오래된 나무 밑에 어릴 적 편지를 묻었어요.", "편지를 파 봤는데 나무뿌리가 꼭 쥐고 있더라고요. 그냥 뒀어요.", "새로 핀 꽃에 당신 이름을 붙였어요. 보라색이에요. 제 이름도 넣었어요."],
    murmurs: ["물은 천천히.", "너도 피었구나."], likes: "book", parcel: "이름 없는 꽃씨",
  },
  {
    id: "magician", name: "루카", role: "거리의 마술사", path: [[18.8, 30]], look: ["hair.part", "#2c2a3a", "face.wink", "outfit.white-tuxedo", "hat.top", "pet.bunny", "glasses.masquerade", "shoes.boots", PALE],
    hello: "카드 한 장 고르세요. 어, 벌써 골랐네요?",
    lines: ["솔리테어는 혼자 하는 마술이에요. 관객도 나, 속는 사람도 나.", "비둘기는 퇴근했어요. 오늘은 토끼 차례예요.", "가위바위보로 저를 이기면 비밀을 하나 알려 드릴게요."],
    secrets: ["비밀은요, 토끼가 마술사고 저는 조수라는 거예요.", "모자 속에는 정말 다른 곳으로 가는 문이 있어요. 도넛 가게요.", "마지막 마술은 사라지는 거였는데, 이제 안 하려고요. 여기 있을래요."],
    murmurs: ["수리수리…", "소매에는 아무것도 없습니다!"], likes: "donut", parcel: "자꾸 사라지는 카드", play: "rps", link: { href: "/arcade/solitaire", label: "솔리테어 하러 가기" },
  },
  {
    id: "fortune", name: "세라", role: "별점술사", path: [[23, 29.6]], look: ["hair.comet-tail", "#4a4a8a", "face.starry-eyes", "outfit.star-gown", "hat.moon-pins", "hand.spirit-orb", "shoes.glass-heels", PALE],
    hello: "올 줄 알았어요. 별이 그랬거든요.",
    lines: ["운세는 정해진 게 아니라 날씨 같은 거예요. 우산은 직접 챙겨야죠.", "뽑기 전에 저를 찾는 분이 많아요. 확률은 안 바뀌어요. 마음은 바뀌고요.", "별을 보느라 저녁을 자주 걸러요. 생선구이라도 있으면 좋겠네요."],
    secrets: ["수정 구슬에는 사실 제 얼굴만 비쳐요.", "제 운세는 안 봐요. 한 번 봤는데 '좋은 사람을 만난다'고 나왔거든요.", "그 점괘가 맞았어요. 오늘 확인했어요."],
    murmurs: ["오늘 별이 가깝네.", "흐음, 보여요…"], likes: "fish", parcel: "별가루 한 줌", play: "fortune",
  },
  // ---- 순찰 훈련장 ----
  {
    id: "instructor", name: "강철", role: "호랑이 교관", path: [[41.6, 26.8]], look: ["hair.crop", "#2a2624", "face.sharp", "outfit.swat", "hat.bandana", "hand.police-baton", "shoes.swat-boots", DEEP],
    hello: "목소리가 작다! 다시 인사!",
    lines: ["반응속도는 눈이 아니라 마음이다! 놀라지 않으면 늦지 않는다!", "달리기는 매일! 비가 와도! 졸려도!", "훈련이 끝나면 커피다! 이것도 명령이다!"],
    secrets: ["사실 고함을 지르면 목이 아프다. 집에서는 속삭인다.", "훈련생들이 졸업할 때마다 뒤에서 운다. 비밀이다!", "너에게는 더 가르칠 게 없다. 그래도 매일 와라. 명령이다."],
    murmurs: ["하나! 둘!", "거기, 허리 펴!"], likes: "coffee", parcel: "빛바랜 호루라기", play: "rps", link: { href: "/arcade/reaction", label: "반응속도 재러 가기" },
  },
  {
    id: "trainee", name: "새별", role: "의욕 넘치는 훈련생", path: [[48, 25]], look: ["hair.tucked-bob", "#3a4a6a", "face.bright", "outfit.patrol", "hat.beanie", "shoes.canvas"],
    hello: "충성! 아, 아직 배우는 중이라 경례가 반대 손이에요!",
    lines: ["허들은 넘는 게 아니라 달래는 거래요. 저는 매번 화를 내요.", "교관님은 무섭지만 도넛을 드리면 웃으세요. 사실 제가 먹고 싶은 거예요.", "언젠가 순찰차를 몰 거예요. 면허는 다음 달에 봐요."],
    secrets: ["면허는 떨어졌어요. 주차에서요.", "넘어질 때마다 땅이랑 친해지는 기분이에요.", "첫 순찰 짝은 꼭 당신이었으면 좋겠어요."],
    murmurs: ["충성!", "한 번만 더 해 볼게요!"], likes: "donut", parcel: "훈련 일지", link: { href: "/arcade/endless-run", label: "달리기 하러 가기" },
  },
  {
    id: "medic", name: "다온", role: "의무관", path: [[43, 31.2]], look: ["hair.long-part", "#6a4a4a", "face.calm", "outfit.snow-robe", "accessory.satchel", "shoes.ribbon", PALE],
    hello: "무릎부터 볼까요? 여기 오면 다들 무릎이에요.",
    lines: ["물을 많이 마셔요. 게임하는 동안에도요.", "눈이 피곤하면 먼 산을 봐요. 훈련장 북쪽 숲이 딱 좋아요.", "환자가 준 들꽃을 말려서 약장에 붙여 둬요."],
    secrets: ["저는 피를 무서워해요. 그래서 무릎만 봐요.", "교관님이 제일 자주 오세요. 목 때문에요.", "아프지 않아도 와도 돼요. 당신은 언제나요."],
    murmurs: ["붕대가 또 떨어졌네.", "뛰지 말고 걸어요!"], likes: "flower", parcel: "새 붕대 묶음",
  },
  {
    id: "dog-handler", name: "진우", role: "순찰견 훈련사", path: [[47, 29.6], [51.4, 30]], look: ["hair.side-sweep", "#7a5236", "face.smile", "outfit.patrol", "pet.police-dog", "shoes.boots", TAN],
    hello: "앉아! 아, 당신 말고 얘요.",
    lines: ["이 친구 계급이 저보다 높아요. 먼저 경례해 주세요.", "냄새만으로 범인을 찾아요. 가끔은 생선구이를 먼저 찾고요.", "잘했을 때 바로 칭찬하는 게 비결이에요. 사람도 똑같아요."],
    secrets: ["어릴 때 강아지를 잃어버렸어요. 그래서 이 일을 해요.", "이 아이가 처음 찾아낸 건 저였어요. 숲에서 길을 잃었거든요.", "얘가 꼬리를 이렇게 흔드는 사람은 당신뿐이에요."],
    murmurs: ["옳지, 잘한다!", "기다려!"], likes: "fish", parcel: "잘근잘근 씹힌 장난감",
  },
  // ---- 놀이마당 ----
  {
    id: "village-head", name: "한돌", role: "놀이마당 이장", path: [[3.9, 47]], look: ["hair.slick", "#d8d4cc", "face.smile", "outfit.hanbok-coat", "main:#7a4a3a", "hat.gat", "shoes.boots", TAN],
    hello: "어이구, 어서 와요! 사람이 많아야 놀이가 되지요.",
    lines: ["윷은 던지는 게 아니라 놓는 거라고 했어요. 저는 늘 멍석 밖에 놓지만요.", "말은 업고 가면 빠르지만, 잡히면 두 배로 아파요.", "명절에는 옛이야기를 읽어 줘요. 새 이야기책이 있으면 좋겠네요."],
    secrets: ["이장 선거에는 저 혼자 나왔어요. 두 표 차이로 이겼고요.", "윷가락 하나에 몰래 점을 찍어 뒀어요. 어느 것인지 저도 까먹었어요.", "다음 이장은 자네가 하게. 도장도 새겨 놨어."],
    murmurs: ["모야, 나와라!", "한 판 더 하세!"], likes: "book", parcel: "반들반들한 윷가락", link: { href: "/yut/big", label: "윷놀이 하러 가기" },
  },
  {
    id: "drummer", name: "신명", role: "풍물패 상쇠", path: [[-3.9, 47.2]], look: ["hair.warrior-tail", "#2a2426", "face.smile", "outfit.tiger-hanbok", "hat.bandana", "main:#b04a3a", "shoes.boots", TAN],
    hello: "덩기덕 쿵덕! 어깨가 들썩이면 이미 풍물패예요.",
    lines: ["박자는 심장이 먼저 알아요. 손은 따라가기만 하면 돼요.", "비 오는 날에는 북소리가 더 멀리 가요.", "한바탕 놀고 나면 생선구이에 밥 한 그릇이죠!"],
    secrets: ["어릴 때는 너무 조용해서 다들 걱정했대요.", "첫 북은 쌀독 뚜껑이었어요. 어머니가 아직도 찾으세요.", "다음 장단은 당신 걸음에서 따왔어요. 쿵, 덕, 쿵!"],
    murmurs: ["얼쑤!", "덩기덕 쿵덕!"], likes: "fish", parcel: "손때 묻은 북채", play: "rps",
  },
  {
    id: "rice-cake", name: "순덕", role: "떡집 할머니", path: [[10.8, 46.4]], look: ["hair.binyeo", "#cfcac2", "face.smile", "outfit.hanbok-dress", "main:#6a8a6a", "shoes.kkotsin"],
    hello: "아이고, 말랐네. 이거 하나 먹고 가.",
    lines: ["떡은 뜨거울 때 먹어야 해. 사랑도 그렇고.", "떡에는 커피가 어울린다더구먼. 먹어 보니 정말 그래.", "떡메는 셋이 쳐야 제맛이야. 혼자 치면 팔만 아파."],
    secrets: ["이장이랑은 소꿉친구야. 울보였어.", "이 꽃신은 시집올 때 신은 거야. 아직도 꼭 맞아.", "우리 손주 하자. 설날에 꼭 와. 떡국 끓여 놓을게."],
    murmurs: ["떡 사려어!", "하나 더 먹어."], likes: "coffee", parcel: "김이 나는 시루떡",
  },
  {
    id: "kite-kid", name: "단비", role: "연 날리는 아이", path: [[-4.4, 50.8], [4, 51.2]], look: ["hair.twin-tails", "#3a2c30", "face.cat-grin", "outfit.hanbok-dress", "accessory.bell-collar", "shoes.fur"],
    hello: "잡아 봐라! 못 잡겠지!",
    lines: ["연은 놓아줄 때 제일 높이 날아요. 할머니가 그랬어요.", "떡집 할머니 떡을 세 개 먹으면 하나 더 주세요. 진짜예요.", "도넛 있어요? 없으면 가위바위보라도 해요!"],
    secrets: ["제 연은 구름에 걸려 있어요. 아직 안 끊어졌어요.", "소원을 적어서 날렸는데 뭐라고 썼는지는 비밀이에요.", "사실은 '같이 놀 사람이 생기게 해 주세요'였어요. 이루어졌어요!"],
    murmurs: ["나 잡아 봐라!", "바람 분다!"], likes: "donut", parcel: "꼬리 긴 방패연", play: "rps",
  },
  // ---- 도박장 ----
  {
    id: "manager", name: "제인", role: "도박장 지배인", path: [[33.5, 43]], look: ["hair.long-part", "#7a2a34", "face.wink", "outfit.night-lace", "accessory.jewel-necklace", "shoes.glass-heels", PALE],
    hello: "어서 오세요. 오늘은 운이 좋아 보이시네요. 다들 그렇게 시작하죠.",
    lines: ["하루에 잃을 수 있는 만큼은 정해져 있어요. 그게 이 집의 품위랍니다.", "이기는 비결이요? 이겼을 때 일어나는 거예요. 아무도 안 하지만요.", "꽃병이 비었네요. 들꽃이라도 꽂아 두면 좋을 텐데."],
    secrets: ["저는 한 번도 걸어 본 적이 없어요. 집안의 규칙이죠.", "경찰이 올 때마다 뒷문을 열어 드려요. 서장님도 아세요.", "당신이 오면 늘 연습 탁자로 안내하고 싶어져요. 좋아하는 손님이라서요."],
    murmurs: ["행운을 빌어요.", "천천히 즐기세요."], likes: "flower", parcel: "금박을 입힌 초대장", link: { href: "/casino", label: "도박장 들어가기" },
  },
  {
    id: "retired-gambler", name: "구철", role: "손을 씻은 타짜", path: [[38, 46]], look: ["hair.pompadour", "#4a4038", "face.sharp", "outfit.black-coat", "glasses.sun", "shoes.boots", TAN],
    hello: "손은 눈보다 빠르지. 그런데 눈보다 빠른 건 후회야.",
    lines: ["섯다는 패가 아니라 얼굴로 하는 거다. 나는 그래서 안경을 쓰지.", "크게 딴 날이 제일 위험해. 다음 날 또 오게 되거든.", "요즘은 책을 읽어. 뒤집어도 같은 이야기라 마음이 편해."],
    secrets: ["마지막 판에서 이겼어. 상대가 일부러 져 준 거였지.", "그 상대가 지금 놀이 정원에서 바둑을 두고 있어.", "너는 여기 말고 정원에 가라. 나도 곧 갈 테니."],
    murmurs: ["그 패는 접어.", "눈보다 빠르지."], likes: "book", parcel: "모서리가 닳은 화투", play: "rps",
  },
  {
    id: "jester", name: "삐에", role: "도박장 광대", path: [[32.4, 48.3], [39.4, 48.5]], look: ["hair.cloud", "#c04a5a", "face.cat-grin", "outfit.harlequin", "shoes.jester-shoes", "accessory.silk-bow", PALE],
    hello: "짜잔! 놀랐죠? 안 놀랐다고요? 그럼 다시!",
    lines: ["슬롯머신은 저를 보고 웃어요. 저는 슬롯머신을 보고 울고요.", "공 다섯 개까지 던질 수 있어요. 받는 건 두 개고요.", "공연이 끝나면 커피 한 잔이에요. 분장이 안 지워지게 빨대로요."],
    secrets: ["분장을 지우면 아무도 못 알아봐요. 어제 옆에 앉아 있었는데 몰랐죠?", "원래 꿈은 판사였어요. 지금은 웃음에 판결을 내려요.", "당신이 웃으면 그날 공연은 성공이에요."],
    murmurs: ["짜잔!", "하하, 호호!"], likes: "coffee", parcel: "용수철 든 상자", play: "rps",
  },
  {
    id: "undercover", name: "정모", role: "수상한 관광객", path: [[38.8, 43.2]], look: ["hair.layered", "#5a4a3a", "face.calm", "outfit.detective", "glasses.gold-chain", "hat.feather", "shoes.boots"],
    hello: "저는 평범한 관광객입니다. 무전기는 장식입니다.",
    lines: ["치직. '목표 이상 없음.' …아, 라디오예요. 라디오.", "경찰이 출동하면 화살표를 차례대로 누르세요. 관광객의 상식입니다.", "잠복, 아니 관광에는 생선구이 도시락이 최고입니다."],
    secrets: ["벌써 들켰군요. 사실 형사입니다. 다들 알고 있었다고요?", "잠복 석 달째입니다. 범인보다 단골이 되어 버렸습니다.", "임무가 끝나도 이 동네에 남기로 했습니다. 이제 진짜 관광객입니다."],
    murmurs: ["치직, 이상 무.", "아름다운 풍경이군."], likes: "fish", parcel: "신문지로 싼 꾸러미",
  },
];

export const findResident = (id: string) => RESIDENTS.find((r) => r.id === id);

export const FORTUNES = [
  "크게 길함. 망설이던 일을 오늘 시작하면 끝이 좋아요.", "길함. 오래 연락하지 않은 동료에게 먼저 인사해 보세요.", "길함. 두 번째로 떠오른 답이 맞는 날이에요.",
  "조금 길함. 서두르지 않으면 기록이 따라와요.", "조금 길함. 왼쪽 길에서 반가운 사람을 만나요.", "보통. 물을 자주 마시면 하루가 길어져요.", "보통. 오늘은 구경만 해도 재미있는 날이에요.",
  "조금 조심. 지갑보다 욕심을 먼저 닫아 두세요.", "조심. 마지막 한 판은 내일로 미루는 게 좋아요.", "엉뚱함. 고양이를 만나면 꼭 인사하세요. 이유는 별도 몰라요.",
] as const;
