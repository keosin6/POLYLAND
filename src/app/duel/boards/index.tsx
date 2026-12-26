import type { ComponentType } from "react";
import type { AnyState, DuelGameId } from "@/modules/duel/games";
import { AlkkagiBoard } from "./Alkkagi";
import { ChessBoard } from "./Chess";
import type { BoardProps } from "./Grid";
import { JanggiBoard } from "./Janggi";
import { OmokBoard, OthelloBoard } from "./Stones";

export const BOARDS = { chess: ChessBoard, janggi: JanggiBoard, omok: OmokBoard, othello: OthelloBoard, alkkagi: AlkkagiBoard } as unknown as Readonly<Record<DuelGameId, ComponentType<BoardProps<AnyState>>>>;
