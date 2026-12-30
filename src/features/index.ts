import type { Plugin } from 'obsidian';
import type { Modulo } from '../core/feature';
import { carrossel } from './carrossel';
import { revisoes } from './revisoes';

export const modulos: Modulo<Plugin>[] = [revisoes, carrossel];
