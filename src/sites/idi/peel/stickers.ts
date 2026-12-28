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
import airTray from "../stickers/tray/air.svg?no-inline";
import cheeseTray from "../stickers/tray/cheese.svg?no-inline";
import freezeTray from "../stickers/tray/freeze.svg?no-inline";
import lechefTray from "../stickers/tray/lechef.svg?no-inline";
import produceTray from "../stickers/tray/produce.svg?no-inline";
import snackTray from "../stickers/tray/snack.svg?no-inline";
import specialtyTray from "../stickers/tray/specialty.svg?no-inline";

/** The files are drawn with their lettering as outlines, so they need no font. */
export const STICKERS = { produce, air, cheese, freeze, specialty, lechef, snack, Guam: guam, Rota: rota, Tinian: tinian, Saipan: saipan, Majuro: majuro };
export type StickerId = keyof typeof STICKERS;
/** The seven at 34 to 54px, where small print would be specks: the same outline and colors, with only the word or the emblem. */
export const TRAY = { produce: produceTray, air: airTray, cheese: cheeseTray, freeze: freezeTray, specialty: specialtyTray, lechef: lechefTray, snack: snackTray };
