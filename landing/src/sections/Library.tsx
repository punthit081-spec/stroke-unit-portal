import { forceLink, forceManyBody, forceSimulation, forceX, forceY, type Simulation, type SimulationLinkDatum, type SimulationNodeDatum } from 'd3-force';
import { useEffect, useMemo, useRef, useState } from 'react';
import { doiUrl, LESSONS, PUBLICATIONS, TOPICS, type TopicId } from '../content';
import { useWidth } from '../useWidth';

interface Node extends SimulationNodeDatum { id: string; kind: 'topic' | 'paper' | 'lesson'; label: string; name: string }
type Link = SimulationLinkDatum<Node> & { source: Node; target: Node };
const HEIGHT = 440;
const topicIds = Object.keys(TOPICS) as TopicId[];

function buildGraph() {
  const nodes: Node[] = [
    ...topicIds.map((id) => ({ id, kind: 'topic' as const, label: TOPICS[id], name: `หัวข้อ ${TOPICS[id]}` })),
    ...PUBLICATIONS.map((paper, i) => ({ id: paper.id, kind: 'paper' as const, label: String(i + 1), name: `งานวิจัย ${i + 1} ${paper.author} ${paper.year}` })),
    ...LESSONS.map((lesson) => ({ id: lesson.id, kind: 'lesson' as const, label: lesson.title, name: `บทเรียน ${lesson.title}` }))
  ];
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const links: Link[] = [...PUBLICATIONS, ...LESSONS].flatMap(({ id, topics }) => topics.map((topic) => ({ source: byId.get(id)!, target: byId.get(topic)! })));
  return { nodes, links };
}

const halfWidth = (node: Node) => (node.kind === 'paper' ? 14 : Math.max(26, node.label.length * 4.1 + 12));
const halfHeight = (node: Node) => (node.kind === 'paper' ? 14 : 15);

// ป้ายเป็นสี่เหลี่ยมยาว จึงกันซ้อนตามกรอบจริง และไม่ให้หลุดขอบผัง
function keepApart(nodes: Node[], width: number) {
  return () => {
    for (let i = 0; i < nodes.length; i += 1) for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i], b = nodes[j], dx = b.x! - a.x!, dy = b.y! - a.y!;
      const ox = halfWidth(a) + halfWidth(b) + 8 - Math.abs(dx), oy = halfHeight(a) + halfHeight(b) + 8 - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;
      if (ox < oy) { const push = (dx < 0 ? -ox : ox) / 2; a.x! -= push; b.x! += push; }
      else { const push = (dy < 0 ? -oy : oy) / 2; a.y! -= push; b.y! += push; }
    }
    nodes.forEach((node) => {
      node.x = Math.max(halfWidth(node) + 1, Math.min(width - halfWidth(node) - 1, node.x!));
      node.y = Math.max(halfHeight(node) + 8, Math.min(HEIGHT - halfHeight(node) - 8, node.y!));
    });
  };
}

function Graph({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null) => void }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const graph = useMemo(buildGraph, []);
  const simulation = useRef<Simulation<Node, Link>>(null);
  const [, redraw] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);
  const drag = useRef<{ node: Node; moved: boolean } | null>(null);

  useEffect(() => {
    if (!width) return;
    const current = forceSimulation<Node>(graph.nodes)
      .force('link', forceLink<Node, Link>(graph.links).distance(width < 520 ? 60 : 95).strength(0.3))
      .force('charge', forceManyBody().strength(width < 520 ? -170 : -420))
      .force('x', forceX<Node>(width / 2).strength(0.05)).force('y', forceY<Node>(HEIGHT / 2).strength(0.14))
      .force('apart', keepApart(graph.nodes, width))
      .on('tick', () => redraw((n) => n + 1));
    // จัดวางให้เสร็จก่อนแสดง ผังจึงไม่ดิ้นตอนเปิดหน้า
    current.stop().tick(260);
    simulation.current = current;
    redraw((n) => n + 1);
    return () => { current.stop(); };
  }, [graph, width]);

  const focus = hovered ?? selected;
  const near = useMemo(() => {
    if (!focus) return null;
    const ids = new Set([focus]);
    graph.links.forEach(({ source, target }) => { if (source.id === focus) ids.add(target.id); if (target.id === focus) ids.add(source.id); });
    return ids;
  }, [focus, graph]);

  const px = (node: Node) => node.x ?? 0, py = (node: Node) => node.y ?? 0;
  const position = (event: React.PointerEvent) => {
    const box = ref.current!.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };

  return (
    <div ref={ref} className="graph">
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="group" aria-label="ความเชื่อมโยงระหว่างหัวข้อ งานวิจัย และบทเรียน"
          onPointerMove={(event) => {
            if (!drag.current) return;
            drag.current.moved = true;
            [drag.current.node.fx, drag.current.node.fy] = position(event);
            simulation.current?.alphaTarget(0.2).restart();
          }}
          onPointerUp={() => {
            if (!drag.current) return;
            const { node, moved } = drag.current;
            node.fx = node.fy = null;
            simulation.current?.alphaTarget(0);
            drag.current = null;
            if (!moved) onSelect(selected === node.id ? null : node.id);
          }}
          onPointerCancel={() => { if (drag.current) { drag.current.node.fx = drag.current.node.fy = null; drag.current = null; simulation.current?.alphaTarget(0); } }}>
          {graph.links.map((link, i) => (
            <line key={i} x1={px(link.source)} y1={py(link.source)} x2={px(link.target)} y2={py(link.target)} data-on={focus ? link.source.id === focus || link.target.id === focus : undefined} />
          ))}
          {graph.nodes.map((node) => (
            <g key={node.id} className={`node ${node.kind}`} transform={`translate(${px(node)} ${py(node)})`} role="button" tabIndex={0}
              aria-label={node.name} aria-pressed={selected === node.id} data-dim={near ? !near.has(node.id) : undefined}
              onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(node.id); }} onPointerLeave={() => setHovered(null)}
              onPointerDown={(event) => { event.currentTarget.ownerSVGElement!.setPointerCapture(event.pointerId); drag.current = { node, moved: false }; }}
              onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(selected === node.id ? null : node.id); } }}>
              {node.kind === 'paper' ? <circle r={13} /> : <rect x={-halfWidth(node)} y={-15} width={halfWidth(node) * 2} height={30} />}
              <text dy="0.36em">{node.label}</text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

export function Library() {
  const [selected, setSelected] = useState<string | null>(null);
  const [word, setWord] = useState('');
  const lesson = LESSONS.find(({ id }) => id === selected);
  const topics: TopicId[] | null = selected && selected in TOPICS ? [selected as TopicId] : lesson ? lesson.topics : null;
  const isPaper = PUBLICATIONS.some(({ id }) => id === selected);
  const needle = word.trim().toLowerCase();
  const shown = PUBLICATIONS.map((paper, i) => ({ ...paper, number: i + 1 })).filter((paper) =>
    (isPaper ? paper.id === selected : !topics || paper.topics.some((topic) => topics.includes(topic)))
    && (!needle || `${paper.title} ${paper.author} ${paper.year} ${paper.finding} ${paper.topics.map((t) => TOPICS[t]).join(' ')}`.toLowerCase().includes(needle)));
  const label = selected && (topics && !lesson ? TOPICS[selected as TopicId] : lesson?.title ?? `งานวิจัย ${shown[0]?.number ?? ''}`);

  return (
    <>
      <h2>งานวิจัยที่อยู่เบื้องหลังงานประจำวัน</h2>
      <p className="lead">แตะหัวข้อ เลขงานวิจัย หรือบทเรียนในผัง เพื่อดูเฉพาะเรื่องที่เกี่ยวข้อง</p>
      <Graph selected={selected} onSelect={setSelected} />
      <ul className="keys"><li><i className="k-topic" />หัวข้อ</li><li><i className="k-paper" />งานวิจัย</li><li><i className="k-lesson" />บทเรียนในเว็บนี้</li></ul>
      <div className="library-tools">
        <label>ค้นหา<input className="input" type="search" value={word} onChange={(event) => setWord(event.target.value)} placeholder="เช่น การกลืน หรือ DAWN" /></label>
        <p role="status">{shown.length} จาก {PUBLICATIONS.length} เรื่อง{label ? ` ใน “${label}”` : ''}</p>
        {(selected || needle) && <button type="button" className="btn" onClick={() => { setSelected(null); setWord(''); }}>แสดงทั้งหมด</button>}
      </div>
      {lesson && <p className="lesson-link"><a href={lesson.href}>เปิดบทเรียน {lesson.title}</a></p>}
      <ol className="papers">
        {shown.map((paper) => (
          <li key={paper.id}>
            <span className="number" aria-hidden="true">{paper.number}</span>
            <div>
              <h3 lang="en"><a href={doiUrl(paper.doi)} target="_blank" rel="noopener noreferrer">{paper.title}</a></h3>
              <p>{paper.finding}</p>
              <p className="meta">{paper.author} {paper.journal} {paper.year}</p>
            </div>
          </li>
        ))}
      </ol>
      {!shown.length && <p className="lead">ไม่พบงานวิจัยที่ตรงกัน ลองใช้คำอื่น</p>}
    </>
  );
}
