import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Play, Pause, RotateCcw, Activity } from 'lucide-react';

// Dijkstra Implementation
function dijkstra(graph, start, end, getCost) {
  const distances = new Map();
  const previous = new Map();
  const visited = new Set();
  const steps = [];

  graph.nodes.forEach(node => distances.set(node.id, Infinity));
  distances.set(start, 0);

  const queue = [[start, 0]];
  let stepNum = 0;

  while (queue.length > 0) {
    queue.sort((a, b) => a[1] - b[1]);
    const [current, currentDist] = queue.shift();

    if (visited.has(current)) continue;
    visited.add(current);

    steps.push({
      step: stepNum++,
      visited: new Set(visited),
      current,
      distances: new Map(distances),
      queue: [...queue],
      message: `Visiting ${current} (distance: ${currentDist.toFixed(1)} km)`
    });

    if (current === end) break;

    const neighbors = graph.edges.filter(e => e.from === current);

    for (const edge of neighbors) {
      if (visited.has(edge.to)) continue;

      const cost = getCost(edge);
      const newDist = currentDist + cost;

      if (newDist < (distances.get(edge.to) || Infinity)) {
        distances.set(edge.to, newDist);
        previous.set(edge.to, current);
        queue.push([edge.to, newDist]);

        steps.push({
          step: stepNum++,
          visited: new Set(visited),
          current,
          distances: new Map(distances),
          queue: [...queue],
          message: `Updated ${edge.to} via ${current} (distance: ${newDist.toFixed(1)} km)`,
          relaxedEdge: { from: current, to: edge.to }
        });
      }
    }
  }

  const path = [];
  let curr = end;
  while (curr) {
    path.unshift(curr);
    curr = previous.get(curr);
  }

  return {
    path: path.length > 1 ? path : [],
    cost: distances.get(end) || Infinity,
    steps
  };
}

// Bellman-Ford Implementation
function bellmanFord(graph, start, end, getCost) {
  const distances = new Map();
  const previous = new Map();
  const steps = [];

  graph.nodes.forEach(node => distances.set(node.id, Infinity));
  distances.set(start, 0);

  let stepNum = 0;

  for (let i = 0; i < graph.nodes.length - 1; i++) {
    let updated = false;

    for (const edge of graph.edges) {
      const u = edge.from;
      const v = edge.to;
      const cost = getCost(edge);

      const distU = distances.get(u);
      const distV = distances.get(v);

      if (distU !== Infinity && distU + cost < distV) {
        distances.set(v, distU + cost);
        previous.set(v, u);
        updated = true;

        steps.push({
          step: stepNum++,
          visited: new Set([...previous.values()]),
          current: u,
          distances: new Map(distances),
          queue: [],
          message: `Round ${i + 1}: Updated ${v} via ${u} (distance: ${(distU + cost).toFixed(1)} km)`,
          relaxedEdge: { from: u, to: v }
        });
      }
    }

    if (!updated) break;
  }

  let hasNegativeCycle = false;
  for (const edge of graph.edges) {
    const u = edge.from;
    const v = edge.to;
    const cost = getCost(edge);
    const distU = distances.get(u);
    const distV = distances.get(v);

    if (distU !== Infinity && distU + cost < distV) {
      hasNegativeCycle = true;
      break;
    }
  }

  const path = [];
  let curr = end;
  const visited = new Set();

  while (curr && !visited.has(curr)) {
    visited.add(curr);
    path.unshift(curr);
    curr = previous.get(curr);
  }

  const validPath = !hasNegativeCycle && path.length > 0 && path[0] === start ? path : [];

  return {
    path: validPath,
    cost: distances.get(end) !== Infinity ? distances.get(end) : Infinity,
    steps,
    hasNegativeCycle
  };
}

// A* Algorithm Implementation
function aStar(graph, start, end, getCost) {
  const distances = new Map();
  const previous = new Map();
  const visited = new Set();
  const steps = [];

  graph.nodes.forEach(node => distances.set(node.id, Infinity));
  distances.set(start, 0);

  const heuristic = (nodeId) => {
    const node = graph.nodes.find(n => n.id === nodeId);
    const endNode = graph.nodes.find(n => n.id === end);
    if (!node || !endNode) return 0;

    const latDiff = (node.lat - endNode.lat) * 111;
    const lonDiff = (node.lon - endNode.lon) * 111 * Math.cos(node.lat * Math.PI / 180);
    return Math.sqrt(latDiff * latDiff + lonDiff * lonDiff);
  };

  const queue = [[start, 0 + heuristic(start)]];
  let stepNum = 0;

  while (queue.length > 0) {
    queue.sort((a, b) => a[1] - b[1]);
    const [current] = queue.shift();

    if (visited.has(current)) continue;
    visited.add(current);

    const currentDist = distances.get(current);

    steps.push({
      step: stepNum++,
      visited: new Set(visited),
      current,
      distances: new Map(distances),
      queue: [...queue],
      message: `Visiting ${current} (distance: ${currentDist.toFixed(1)} km)`
    });

    if (current === end) break;

    const neighbors = graph.edges.filter(e => e.from === current);

    for (const edge of neighbors) {
      if (visited.has(edge.to)) continue;

      const cost = getCost(edge);
      const newDist = currentDist + cost;

      if (newDist < distances.get(edge.to)) {
        distances.set(edge.to, newDist);
        previous.set(edge.to, current);
        const fScore = newDist + heuristic(edge.to);
        queue.push([edge.to, fScore]);

        steps.push({
          step: stepNum++,
          visited: new Set(visited),
          current,
          distances: new Map(distances),
          queue: [...queue],
          message: `Updated ${edge.to} via ${current} (distance: ${newDist.toFixed(1)} km)`,
          relaxedEdge: { from: current, to: edge.to }
        });
      }
    }
  }

  const path = [];
  let curr = end;
  while (curr) {
    path.unshift(curr);
    curr = previous.get(curr);
  }

  return {
    path: path.length > 1 ? path : [],
    cost: distances.get(end) !== Infinity ? distances.get(end) : Infinity,
    steps
  };
}

// Simple Graph Data with 8 Locations
const createSampleGraph = () => {
  return {
    nodes: [
      { id: 'A', lat: 40.7589, lon: -73.9851, label: 'Times Square' },
      { id: 'B', lat: 40.7614, lon: -73.9776, label: 'Grand Central' },
      { id: 'C', lat: 40.7505, lon: -73.9934, label: 'Penn Station' },
      { id: 'D', lat: 40.7489, lon: -73.9680, label: 'Empire State' },
      { id: 'E', lat: 40.7425, lon: -73.9875, label: 'Flatiron' },
      { id: 'F', lat: 40.7308, lon: -73.9973, label: 'Union Square' },
      { id: 'G', lat: 40.7180, lon: -74.0027, label: 'Chinatown' },
      { id: 'H', lat: 40.7060, lon: -74.0087, label: 'Brooklyn Bridge' }
    ],
    edges: [
      { from: 'A', to: 'B', distance: 1.2, speed_limit: 25, traffic_factor: 0.8 },
      { from: 'A', to: 'C', distance: 1.0, speed_limit: 25, traffic_factor: 0.7 },
      { from: 'B', to: 'D', distance: 1.5, speed_limit: 30, traffic_factor: 0.9 },
      { from: 'C', to: 'E', distance: 1.1, speed_limit: 25, traffic_factor: 0.85 },
      { from: 'D', to: 'E', distance: 0.9, speed_limit: 30, traffic_factor: 0.95 },
      { from: 'E', to: 'F', distance: 1.3, speed_limit: 25, traffic_factor: 0.9 },
      { from: 'F', to: 'G', distance: 1.4, speed_limit: 25, traffic_factor: 0.85 },
      { from: 'G', to: 'H', distance: 0.9, speed_limit: 25, traffic_factor: 0.78 }
    ]
  };
};

// Main App Component
export default function RouteFinder() {
  const [graph] = useState(createSampleGraph());
  const [algorithm, setAlgorithm] = useState('dijkstra');
  const [startNode, setStartNode] = useState('A');
  const [endNode, setEndNode] = useState('H');
  const [costMode, setCostMode] = useState('distance');
  const [trafficWeight, setTrafficWeight] = useState(0.5);
  const [result, setResult] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const canvasRef = useRef(null);

  const getCost = (edge) => {
    let cost = edge.distance;

    if (costMode === 'eta' && edge.traffic_factor) {
      cost = (edge.distance / (edge.speed_limit * edge.traffic_factor)) * 60 * trafficWeight + cost * (1 - trafficWeight);
    }

    return cost;
  };

  const runAlgorithm = () => {
    let res;

    if (algorithm === 'dijkstra') {
      res = dijkstra(graph, startNode, endNode, getCost);
    } else if (algorithm === 'bellman-ford') {
      res = bellmanFord(graph, startNode, endNode, getCost);
    } else if (algorithm === 'astar') {
      res = aStar(graph, startNode, endNode, getCost);
    }

    setResult(res);
    setCurrentStep(0);
    setIsPlaying(false);
  };

  useEffect(() => {
    let interval;
    if (isPlaying && result?.steps && currentStep < result.steps.length - 1) {
      interval = setInterval(() => {
        setCurrentStep(s => s + 1);
      }, 1000);
    } else if (result?.steps && currentStep >= result.steps.length - 1) {
      setIsPlaying(false);
    }
    return () => clearInterval(interval);
  }, [isPlaying, currentStep, result]);

  useEffect(() => {
    drawGraph();
  }, [graph, result, currentStep]);

  const drawGraph = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    const latitudes = graph.nodes.map(n => n.lat);
    const longitudes = graph.nodes.map(n => n.lon);
    const minLat = Math.min(...latitudes);
    const maxLat = Math.max(...latitudes);
    const minLon = Math.min(...longitudes);
    const maxLon = Math.max(...longitudes);

    const padding = 100;
    const scaleX = (width - 2 * padding) / (maxLon - minLon);
    const scaleY = (height - 2 * padding) / (maxLat - minLat);

    const getX = (lon) => padding + (lon - minLon) * scaleX;
    const getY = (lat) => height - padding - (lat - minLat) * scaleY;

    // Draw edges
    graph.edges.forEach(edge => {
      const fromNode = graph.nodes.find(n => n.id === edge.from);
      const toNode = graph.nodes.find(n => n.id === edge.to);

      const isInPath = result?.path &&
        result.path.indexOf(edge.from) !== -1 &&
        result.path.indexOf(edge.to) === result.path.indexOf(edge.from) + 1;

      const isRelaxed = result?.steps[currentStep]?.relaxedEdge?.from === edge.from &&
        result?.steps[currentStep]?.relaxedEdge?.to === edge.to;

      ctx.beginPath();
      ctx.moveTo(getX(fromNode.lon), getY(fromNode.lat));
      ctx.lineTo(getX(toNode.lon), getY(toNode.lat));
      ctx.strokeStyle = isInPath ? '#10b981' : isRelaxed ? '#f59e0b' : '#4b5563';
      ctx.lineWidth = isInPath ? 6 : isRelaxed ? 5 : 3;
      ctx.stroke();

      // Draw edge weight
      const midX = (getX(fromNode.lon) + getX(toNode.lon)) / 2;
      const midY = (getY(fromNode.lat) + getY(toNode.lat)) / 2;
      ctx.fillStyle = isInPath ? '#10b981' : '#9ca3af';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`${edge.distance.toFixed(1)}km`, midX + 8, midY - 8);

      // Draw arrow
      const angle = Math.atan2(getY(toNode.lat) - getY(fromNode.lat), getX(toNode.lon) - getX(fromNode.lon));
      const arrowSize = 12;
      const arrowX = getX(toNode.lon) - Math.cos(angle) * 22;
      const arrowY = getY(toNode.lat) - Math.sin(angle) * 22;

      ctx.beginPath();
      ctx.moveTo(arrowX, arrowY);
      ctx.lineTo(arrowX - arrowSize * Math.cos(angle - Math.PI / 6), arrowY - arrowSize * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(arrowX - arrowSize * Math.cos(angle + Math.PI / 6), arrowY - arrowSize * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fillStyle = isInPath ? '#10b981' : isRelaxed ? '#f59e0b' : '#4b5563';
      ctx.fill();
    });

    // Draw nodes
    graph.nodes.forEach(node => {
      const x = getX(node.lon);
      const y = getY(node.lat);

      const isStart = node.id === startNode;
      const isEnd = node.id === endNode;
      const isVisited = result?.steps[currentStep]?.visited.has(node.id);
      const isCurrent = result?.steps[currentStep]?.current === node.id;

      ctx.beginPath();
      ctx.arc(x, y, isStart || isEnd ? 18 : 16, 0, 2 * Math.PI);
      ctx.fillStyle = isCurrent ? '#f59e0b' : isStart ? '#10b981' : isEnd ? '#ef4444' : isVisited ? '#6366f1' : '#1f2937';
      ctx.fill();
      ctx.strokeStyle = isCurrent ? '#fbbf24' : isStart ? '#34d399' : isEnd ? '#f87171' : '#9ca3af';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(node.id, x, y + 6);

      ctx.fillStyle = '#e5e7eb';
      ctx.font = '13px sans-serif';
      ctx.fillText(node.label, x, y + 35);

      if (result?.steps?.[currentStep]?.distances?.get(node.id) !== undefined &&
        result.steps[currentStep].distances.get(node.id) !== Infinity) {
        const dist = result.steps[currentStep].distances.get(node.id);
        ctx.fillStyle = '#a3a3a3';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`${dist.toFixed(1)}km`, x, y - 24);
      }
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black text-gray-100">
      {/* Header */}
      <div className="bg-black/50 backdrop-blur-sm border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex justify-center">
            <div className="flex items-center gap-3">
              <MapPin className="w-10 h-10 text-emerald-500" />
              <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                Route Finder
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Control Panel */}
          <div className="lg:col-span-1 space-y-4">
            {/* Algorithm Selection */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg p-5">
              <h2 className="text-lg font-semibold mb-4">Algorithm</h2>
              <div className="space-y-2">
                <button
                  onClick={() => setAlgorithm('dijkstra')}
                  className={`w-full px-4 py-3 rounded-lg font-medium transition-all ${algorithm === 'dijkstra'
                    ? 'bg-gradient-to-r from-emerald-600 to-cyan-600 text-white shadow-lg'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                    }`}
                >
                  Dijkstra
                </button>
                <button
                  onClick={() => setAlgorithm('bellman-ford')}
                  className={`w-full px-4 py-3 rounded-lg font-medium transition-all ${algorithm === 'bellman-ford'
                    ? 'bg-gradient-to-r from-emerald-600 to-cyan-600 text-white shadow-lg'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                    }`}
                >
                  Bellman-Ford
                </button>
                <button
                  onClick={() => setAlgorithm('astar')}
                  className={`w-full px-4 py-3 rounded-lg font-medium transition-all ${algorithm === 'astar'
                    ? 'bg-gradient-to-r from-emerald-600 to-cyan-600 text-white shadow-lg'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                    }`}
                >
                  A* Search
                </button>
              </div>
            </div>

            {/* Route Configuration */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg p-5">
              <h2 className="text-lg font-semibold mb-4">Route Setup</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Start</label>
                  <select
                    value={startNode}
                    onChange={(e) => setStartNode(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {graph.nodes.map(node => (
                      <option key={node.id} value={node.id}>{node.id} - {node.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Destination</label>
                  <select
                    value={endNode}
                    onChange={(e) => setEndNode(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {graph.nodes.map(node => (
                      <option key={node.id} value={node.id}>{node.id} - {node.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Cost Mode */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg p-5">
              <h2 className="text-lg font-semibold mb-4">Cost Mode</h2>
              <div className="space-y-3">
                <button
                  onClick={() => setCostMode('distance')}
                  className={`w-full px-4 py-2 rounded-lg font-medium transition-all ${costMode === 'distance'
                    ? 'bg-gray-700 text-white'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                >
                  Distance
                </button>
                <button
                  onClick={() => setCostMode('eta')}
                  className={`w-full px-4 py-2 rounded-lg font-medium transition-all ${costMode === 'eta'
                    ? 'bg-gray-700 text-white'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                >
                  ETA (with traffic)
                </button>
              </div>

              {costMode === 'eta' && (
                <div className="mt-4">
                  <label className="block text-sm text-gray-400 mb-2">
                    Traffic Weight: {trafficWeight.toFixed(1)}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={trafficWeight}
                    onChange={(e) => setTrafficWeight(parseFloat(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>
              )}
            </div>

            <button
              onClick={runAlgorithm}
              className="w-full bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700 text-white font-semibold py-4 rounded-lg shadow-lg transition-all text-lg"
            >
              Find Route
            </button>
          </div>

          {/* Visualization Area */}
          <div className="lg:col-span-2 space-y-4">
            {/* Graph Canvas */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg p-5">
              <h2 className="text-lg font-semibold mb-4">Map (8 Locations)</h2>
              <canvas
                ref={canvasRef}
                width={900}
                height={650}
                className="w-full bg-gray-950 rounded-lg border border-gray-800"
              />
            </div>

            {/* Algorithm Visualizer */}
            {result && (
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Activity className="w-5 h-5 text-emerald-500" />
                    Algorithm Progress
                  </h2>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentStep(0)}
                      className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-all"
                      title="Reset"
                    >
                      <RotateCcw className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setIsPlaying(!isPlaying)}
                      className="p-2 bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all"
                      title={isPlaying ? 'Pause' : 'Play'}
                    >
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-gray-800 rounded-lg p-4">
                    <div className="text-sm text-gray-400 mb-2">
                      Step {currentStep + 1} of {result.steps.length}
                    </div>
                    <div className="text-base text-gray-200">{result.steps[currentStep]?.message}</div>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max={Math.max(0, result.steps.length - 1)}
                    value={currentStep}
                    onChange={(e) => setCurrentStep(parseInt(e.target.value))}
                    className="w-full accent-emerald-500"
                  />

                  {result.path.length > 0 && (
                    <div className="bg-gradient-to-r from-emerald-900/50 to-cyan-900/50 border border-emerald-700 rounded-lg p-5">
                      <div className="font-semibold text-emerald-400 mb-3 text-lg">✓ Route Found</div>
                      <div className="text-sm text-gray-300 space-y-2">
                        <div>
                          <strong>Path:</strong> {result.path.join(' → ')}
                        </div>
                        <div>
                          <strong>Total Distance:</strong> {result.cost.toFixed(2)} km
                        </div>
                        <div>
                          <strong>Stops:</strong> {result.path.length}
                        </div>
                      </div>
                    </div>
                  )}

                  {result.hasNegativeCycle && (
                    <div className="bg-red-900/30 border border-red-700 rounded-lg p-4">
                      <div className="font-semibold text-red-400">⚠️ Negative Cycle Detected</div>
                      <div className="text-sm text-gray-300">Cannot find shortest path.</div>
                    </div>
                  )}

                  {result.path.length === 0 && !result.hasNegativeCycle && (
                    <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-4">
                      <div className="font-semibold text-yellow-400">⚠️ No Path Found</div>
                      <div className="text-sm text-gray-300">No route exists between these locations.</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}