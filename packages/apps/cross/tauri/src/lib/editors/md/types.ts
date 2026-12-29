import type { SimulationLinkDatum, SimulationNodeDatum } from 'd3';

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export type ViewMode = 'editor' | 'split' | 'preview';

export interface Stats {
  characters: number;
  words: number;
  paragraphs: number;
  headings: number;
}

export interface GraphNode {
  id: string;
  label: string;
  missing: boolean;
  size: number;
}

export interface GraphLink {
  source: string;
  target: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
  dangling: number;
}

export interface SimNode extends GraphNode, SimulationNodeDatum {}

export type SimLink = SimulationLinkDatum<SimNode>;
