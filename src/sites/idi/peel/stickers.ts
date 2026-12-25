import air from "../stickers/air.svg?no-inline";
import cheese from "../stickers/cheese.svg?no-inline";
import freeze from "../stickers/freeze.svg?no-inline";
import guam from "../stickers/guam.svg?no-inline";
import lechef from "../stickers/lechef.svg?no-inline";
import majuro from "../stickers/majuro.svg?no-inline";
import produce from "../stickers/produce.svg?no-inline";
import rota from "../stickers/rota.svg?no-inline";
import saipan from "../stickers/saipan.svg?no-inline";
import snack from "../stickers/snack.svg?no-inline";
import specialty from "../stickers/specialty.svg?no-inline";
import tinian from "../stickers/tinian.svg?no-inline";

/** The files are drawn with their lettering as outlines, so they need no font. */
export const STICKERS = { produce, air, cheese, freeze, specialty, lechef, snack, Guam: guam, Rota: rota, Tinian: tinian, Saipan: saipan, Majuro: majuro };
export type StickerId = keyof typeof STICKERS;
