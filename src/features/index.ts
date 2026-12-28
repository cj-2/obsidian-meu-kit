import type { Plugin } from 'obsidian';
import type { Modulo } from '../core/feature';
import { revisoes } from './revisoes';

export const modulos: Modulo<Plugin>[] = [revisoes];
