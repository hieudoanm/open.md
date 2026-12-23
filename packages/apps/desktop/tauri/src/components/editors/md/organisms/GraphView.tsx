'use client';

import * as d3 from 'd3';
import type { FC } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { TbHierarchy2, TbX } from 'react-icons/tb';
import type { Note, SimLink, SimNode } from '@/lib/editors/md/types';
import { buildGraph } from '@/lib/editors/md/wikilinks';

interface GraphViewProps {
  notes: Note[];
  onOpenNote: (id: string, label?: string) => void;
  onClose: () => void;
}

export const GraphView: FC<GraphViewProps> = ({
  notes,
  onOpenNote,
  onClose,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const data = useMemo(() => buildGraph(notes), [notes]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const resize = (): void => {
      const rect = wrap.getBoundingClientRect();
      setSize({ width: rect.width, height: rect.height });
    };

    resize();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const svgElement = svgRef.current;
    if (!svgElement || size.width === 0 || size.height === 0) return;

    const nodes: SimNode[] = data.nodes.map((node) => ({ ...node }));
    const links: SimLink[] = data.links.map((link) => ({ ...link }));
    const svg = d3.select(svgElement);
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${size.width} ${size.height}`);

    const defs = svg.append('defs');
    defs
      .append('marker')
      .attr('id', 'graph-arrow')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 18)
      .attr('refY', 0)
      .attr('markerWidth', 5)
      .attr('markerHeight', 5)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', 'rgba(100, 116, 139, 0.55)');

    const viewport = svg.append('g');
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 4])
      .on('zoom', (event) => {
        viewport.attr('transform', event.transform.toString());
      });
    svg.call(zoom);

    const simulation = d3
      .forceSimulation<SimNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(links)
          .id((node) => node.id)
          .distance(95)
          .strength(0.45)
      )
      .force('charge', d3.forceManyBody().strength(-260))
      .force('center', d3.forceCenter(size.width / 2, size.height / 2))
      .force('collide', d3.forceCollide<SimNode>(30));

    const link = viewport
      .append('g')
      .attr('stroke', 'rgba(100, 116, 139, 0.42)')
      .attr('stroke-width', 1.2)
      .selectAll<SVGLineElement, SimLink>('line')
      .data(links)
      .join('line')
      .attr('marker-end', 'url(#graph-arrow)');

    const node = viewport
      .append('g')
      .selectAll<SVGGElement, SimNode>('g.graph-node')
      .data(nodes)
      .join('g')
      .attr('class', 'graph-node')
      .attr('cursor', 'pointer')
      .on('click', (event, nodeDatum) => {
        event.stopPropagation();
        onOpenNote(nodeDatum.id, nodeDatum.label);
      });

    node
      .append('circle')
      .attr('r', (nodeDatum) => nodeDatum.size)
      .attr('fill', (nodeDatum) =>
        nodeDatum.missing ? 'transparent' : '#7c3aed'
      )
      .attr('stroke', (nodeDatum) =>
        nodeDatum.missing ? '#94a3b8' : '#5b21b6'
      )
      .attr('stroke-width', 1.8)
      .attr('stroke-dasharray', (nodeDatum) =>
        nodeDatum.missing ? '3 3' : null
      );

    node
      .append('text')
      .text((nodeDatum) => nodeDatum.label)
      .attr('x', 12)
      .attr('y', 4)
      .attr('font-size', 11)
      .attr('fill', 'currentColor')
      .attr('opacity', (nodeDatum) => (nodeDatum.missing ? 0.55 : 0.85));

    const drag = d3
      .drag<SVGGElement, SimNode>()
      .on('start', (event, nodeDatum) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        nodeDatum.fx = nodeDatum.x;
        nodeDatum.fy = nodeDatum.y;
      })
      .on('drag', (event, nodeDatum) => {
        nodeDatum.fx = event.x;
        nodeDatum.fy = event.y;
      })
      .on('end', (event, nodeDatum) => {
        if (!event.active) simulation.alphaTarget(0);
        nodeDatum.fx = null;
        nodeDatum.fy = null;
      });
    node.call(drag);

    simulation.on('tick', () => {
      link
        .attr('x1', (linkDatum) => (linkDatum.source as SimNode).x ?? 0)
        .attr('y1', (linkDatum) => (linkDatum.source as SimNode).y ?? 0)
        .attr('x2', (linkDatum) => (linkDatum.target as SimNode).x ?? 0)
        .attr('y2', (linkDatum) => (linkDatum.target as SimNode).y ?? 0);

      node.attr(
        'transform',
        (nodeDatum) => `translate(${nodeDatum.x ?? 0},${nodeDatum.y ?? 0})`
      );
    });

    return () => {
      simulation.stop();
      svg.on('.zoom', null);
    };
  }, [data, onOpenNote, size]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="card bg-base-100 flex h-[92vh] w-full max-w-6xl flex-col shadow-2xl">
        <div className="border-base-content/10 flex items-center justify-between border-b p-3">
          <div className="flex items-center gap-2">
            <TbHierarchy2 size={18} className="text-primary" />
            <h2 className="text-lg">Graph view</h2>
            <span className="text-base-content/50 text-xs">
              {notes.length} notes · {data.links.length} links · {data.dangling}{' '}
              unresolved
            </span>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close graph">
            <TbX size={16} />
          </button>
        </div>

        <div
          ref={wrapRef}
          className="text-base-content relative min-h-0 flex-1">
          <svg
            ref={svgRef}
            className="h-full w-full"
            aria-label="Notes graph"
          />
          <div className="text-base-content/40 pointer-events-none absolute bottom-3 left-3 text-xs">
            Drag nodes · scroll to zoom · click a node to open or create it
          </div>
        </div>
      </div>
    </div>
  );
};
