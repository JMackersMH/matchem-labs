// Every lab, for the index, the tests and the exporter.
import { lab as pxrd } from './pxrd/lab.js';
import { lab as squid } from './squid/lab.js';
import { lab as sem } from './sem/lab.js';
import { lab as ir } from './ir/lab.js';
import { lab as dsc } from './dsc/lab.js';
import { lab as sps } from './sps/lab.js';
import { lab as raman } from './raman/lab.js';
import { lab as schlenk } from './schlenk/lab.js';
import { lab as rotavap } from './rotavap/lab.js';
import { lab as workup } from './workup/lab.js';
export const LABS = [pxrd, squid, sem, ir, dsc, sps, raman, schlenk, rotavap, workup];
