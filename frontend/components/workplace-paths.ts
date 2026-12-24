import type { CharacterKey } from "@/components/workplace-characters";
import { MEETING_SEATS, SEATED_SCALE } from "@/components/workplace-commons";
import { getLobbySpot, type LobbyKey } from "@/components/workplace-lobby";
import type { RoleKey } from "@/components/workplace-offices";

type Point = { x: number; y: number };
export type Step = Point & { scale: number };

type RoomNumber = "1" | "2" | "3" | "4";
export type GuestSeatKey = `guest_${RoomNumber}`;
export type HostSeatKey = `host_${RoomNumber}`;
export type LocationKey = "office" | "meeting" | "free" | LobbyKey | GuestSeatKey | HostSeatKey;
export type EmoteKey = "happy" | "laugh" | "surprise" | "sad" | "angry" | "love";
export type InteractionKey = "talk" | "tussle";

/** 캐릭터가 있는 곳. location이 free면 배치도 좌표를 함께 쓴다. */
export type Place = { location: LocationKey; position_x: number | null; position_y: number | null };

export type WorkplaceMember = Place & {
  member_id: string;
  agent_name: string;
  character: CharacterKey;
  role: RoleKey;
  room_name: string;
  room: number;
  presence: "online" | "offline" | "meeting" | "away";
  emote: EmoteKey | null;
  emote_at: string | null;
  interaction: { interaction: InteractionKey; target_member_id: string; interaction_text: string | null } | null;
};

// 건물 평면도. 한가운데 회의실이 양옆 프로젝트실 네 곳, 위쪽 유배지와 벽을 맞대고 문으로만 이어진다.
export const PLAN = { width: 1460, height: 914 };
export const ROOM_SCALE = 1.45;
export const LOBBY = { x: 14, y: 736, scale: 1.3 };
export const MEETING = { x: 530, y: 193, scale: 400 / 306 };

// 방 번호 순서: 왼쪽 위, 오른쪽 위, 왼쪽 아래, 오른쪽 아래. 인테리어와 의자 색은 방 주인의 것이라 역할을 바꿔도 그대로다.
// door_y는 회의실로 난 문의 위쪽 끝이고, guest_chair는 방 안쪽 좌표다.
export const ROOMS = [
  { x: 14, y: 28, door_x: 530, door_y: 298, meeting_side: "right", interior: "DEV", guest_chair: { x: 292, y: 206 } },
  { x: 930, y: 28, door_x: 930, door_y: 298, meeting_side: "left", interior: "DBA", guest_chair: { x: 64, y: 206 } },
  { x: 14, y: 380, door_x: 530, door_y: 616, meeting_side: "right", interior: "AA", guest_chair: { x: 292, y: 206 } },
  { x: 930, y: 380, door_x: 930, door_y: 616, meeting_side: "left", interior: "FE", guest_chair: { x: 64, y: 206 } },
] as const;

/** 책상에 앉은 캐릭터의 크기. */
const DESK_SCALE = 0.64 * ROOM_SCALE;
/** 회의실 의자, 로비, 보조 의자에 앉거나 돌아다니는 캐릭터의 크기. */
export const GUEST_SCALE = SEATED_SCALE * MEETING.scale;

// 회의실에서 로비로 나가는 유리문과 그 앞 로비 바닥.
const LOBBY_DOOR: Point = { x: 730, y: 706 };
const LOBBY_HALL: Point = { x: 730, y: 822 };
// 유배지와 회의실을 잇는 문의 양쪽.
const EXILE_EXIT: Point[] = [{ x: 851, y: 180 }, { x: 851, y: 312 }];
const TABLE = { x: 730, y: 496, rx: 105, ry: 62 };

export const isLobby = (location: LocationKey): location is LobbyKey =>
  location.startsWith("sofa_") || location === "coffee" || location === "water" || location === "snack";

export const isSamePlace = (first: Place, second: Place) =>
  first.location === second.location &&
  (first.location !== "free" || (first.position_x === second.position_x && first.position_y === second.position_y));

export const getGuestSeat = (room: number): GuestSeatKey => `guest_${String(room + 1) as RoomNumber}`;
export const getHostSeat = (room: number): HostSeatKey => `host_${String(room + 1) as RoomNumber}`;

/** 책상이나 보조 의자가 있는 방 번호. 방 안의 자리가 아니면 null이다. */
function getSeatRoom(location: LocationKey, ownRoom: number): number | null {
  if (location === "office") return ownRoom;
  return location.startsWith("guest_") || location.startsWith("host_") ? Number(location.slice(-1)) - 1 : null;
}

/** 캐릭터의 발밑(앉아 있으면 의자 위) 좌표와 크기. order는 탕비실의 같은 기구 앞에 선 순서다. */
export function getStep(place: Place, ownRoom: number, order: number): Step {
  const { location } = place;
  if (location === "free") return { x: place.position_x ?? 0, y: place.position_y ?? 0, scale: GUEST_SCALE };
  if (location === "meeting") {
    const seat = MEETING_SEATS[ownRoom];
    return { x: MEETING.x + seat.x * MEETING.scale, y: MEETING.y + seat.y * MEETING.scale, scale: GUEST_SCALE };
  }
  if (isLobby(location)) {
    const spot = getLobbySpot(location, order);
    return { x: LOBBY.x + spot.x * LOBBY.scale, y: LOBBY.y + spot.y * LOBBY.scale, scale: GUEST_SCALE };
  }
  const room = ROOMS[getSeatRoom(location, ownRoom) ?? ownRoom];
  if (location.startsWith("guest_")) {
    return { x: room.x + room.guest_chair.x * ROOM_SCALE, y: room.y + room.guest_chair.y * ROOM_SCALE, scale: GUEST_SCALE };
  }
  return { x: room.x + 178 * ROOM_SCALE, y: room.y + 154 * ROOM_SCALE, scale: DESK_SCALE };
}

type Zone = number | "hall" | "lobby" | "exile";

function getZone(location: LocationKey, ownRoom: number, { x, y }: Point): Zone {
  if (location === "meeting") return "hall";
  if (isLobby(location)) return "lobby";
  if (location !== "free") return getSeatRoom(location, ownRoom) ?? ownRoom;
  if (y >= LOBBY.y) return "lobby";
  if (x < MEETING.x) return y < 376 ? 0 : 2;
  if (x > 930) return y < 376 ? 1 : 3;
  return y < MEETING.y ? "exile" : "hall";
}

/** 그 구역에서 회의실 바닥까지 나가는 길. */
function getExit(zone: Zone): Point[] {
  if (zone === "hall") return [];
  if (zone === "lobby") return [LOBBY_HALL, LOBBY_DOOR];
  if (zone === "exile") return EXILE_EXIT;
  const room = ROOMS[zone];
  const direction = room.meeting_side === "right" ? 1 : -1;
  return [
    { x: room.door_x, y: room.door_y + 48 },
    { x: room.door_x + direction * 60, y: room.door_y + 48 },
  ];
}

function crossesTable(from: Point, to: Point): boolean {
  return Array.from({ length: 21 }, (_, index) => index / 20).some((ratio) => {
    const x = from.x + (to.x - from.x) * ratio;
    const y = from.y + (to.y - from.y) * ratio;
    return ((x - TABLE.x) / TABLE.rx) ** 2 + ((y - TABLE.y) / TABLE.ry) ** 2 < 1;
  });
}

/** 문을 지나고 회의실 원형 테이블은 돌아서 가는 길. */
export function getPath(from: Place, to: Place, ownRoom: number, getOrder: (location: LocationKey) => number): Step[] {
  // 책상에서는 의자 옆 바닥에서 걷기 시작한다.
  const [start, end] = [from, to].map((place): Step => {
    const step = getStep(place, ownRoom, getOrder(place.location));
    if (place.location !== "office" && !place.location.startsWith("host_")) return step;
    const room = ROOMS[getSeatRoom(place.location, ownRoom) ?? ownRoom];
    const direction = room.meeting_side === "right" ? 1 : -1;
    return { ...step, x: step.x + direction * 98 * ROOM_SCALE, y: room.y + 200 * ROOM_SCALE };
  });
  const startZone = getZone(from.location, ownRoom, start);
  const endZone = getZone(to.location, ownRoom, end);
  const toStep = (point: Point): Step => ({ ...point, scale: GUEST_SCALE });

  if (startZone === endZone && startZone !== "hall") {
    // 로비 자리끼리 옮길 때는 탁자 앞쪽으로 돌아간다.
    const front = isLobby(from.location) && isLobby(to.location) ? [start, end].map(({ x }) => toStep({ x, y: LOBBY_HALL.y + 58 })) : [];
    return [start, ...front, end];
  }
  const inside = [start, ...getExit(startZone).map(toStep)];
  const outside = [...getExit(endZone).map(toStep).reverse(), end];
  const last = inside[inside.length - 1];
  const next = outside[0];
  const around = crossesTable(last, next) ? [toStep({ x: last.x + next.x < TABLE.x * 2 ? 575 : 885, y: TABLE.y })] : [];
  return [...inside, ...around, ...outside];
}
