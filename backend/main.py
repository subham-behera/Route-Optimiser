"""
main.py — FastAPI Route Optimiser Backend

Endpoints:
  GET  /                          → health check
  GET  /presets                   → list available presets
  POST /graph/load                → load a preset graph
  POST /graph/custom              → load user-defined graph
  POST /graph/node                → add single node
  POST /graph/edge                → add single edge
  POST /graph/closure             → toggle road closure
  POST /graph/reset-closures      → clear all closures
  GET  /graph                     → serialize current graph
  GET  /graph/connectivity        → DFS reachability from a node
  POST /route/dijkstra            → Dijkstra shortest path
  POST /route/astar               → A* shortest path
  POST /route/bfs                 → BFS shortest path
  POST /route/alternatives        → Yen's k-shortest paths
  POST /benchmark/run             → 50k-node benchmark
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator
from typing import Optional
import time

from graph_engine import graph, Graph
from presets import PRESETS, generate_benchmark_graph

app = FastAPI(
    title="Route Optimiser API",
    description="Mini Google Maps engine — Dijkstra, A*, BFS, Union-Find, Yen's k-shortest",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─────────────────────────────────────────────
#  Request / Response Schemas
# ─────────────────────────────────────────────

class LoadPresetRequest(BaseModel):
    preset: str  # "city" | "highway" | "grid"

class RouteRequest(BaseModel):
    source: str
    destination: str

class AlternativesRequest(BaseModel):
    source: str
    destination: str
    k: int = 3

class ClosureRequest(BaseModel):
    source: str
    target: str
    close: bool = True  # True = close, False = reopen

class NodeRequest(BaseModel):
    id: str
    x: float
    y: float
    label: str = ""

class EdgeRequest(BaseModel):
    source: str
    target: str
    weight: float = 1.0

class CustomGraphRequest(BaseModel):
    nodes: list[dict]
    edges: list[list]  # [[u, v, w], ...]

class ConnectivityRequest(BaseModel):
    source: str

class BenchmarkRequest(BaseModel):
    n: int = 50000
    source: int = 0
    destination: int = 49999
    algorithm: str = "dijkstra"


# ─────────────────────────────────────────────
#  Health
# ─────────────────────────────────────────────

@app.get("/")
def root():
    return {
        "status": "ok",
        "message": "Route Optimiser API — visit /docs for Swagger UI",
        "node_count": len(graph.nodes),
        "edge_count": sum(len(v) for v in graph.adj.values()) // 2,
    }


# ─────────────────────────────────────────────
#  Presets
# ─────────────────────────────────────────────

@app.get("/presets")
def list_presets():
    return {
        key: {"name": v["name"], "description": v["description"]}
        for key, v in PRESETS.items()
    }

@app.post("/graph/load")
def load_preset(req: LoadPresetRequest):
    if req.preset not in PRESETS:
        raise HTTPException(status_code=404, detail=f"Preset '{req.preset}' not found. Available: {list(PRESETS.keys())}")
    preset = PRESETS[req.preset]
    graph.load_from_preset(preset["nodes"], preset["edges"])
    return {
        "message": f"Loaded preset '{req.preset}'",
        "nodes": len(graph.nodes),
        "edges": sum(len(v) for v in graph.adj.values()) // 2,
    }


# ─────────────────────────────────────────────
#  Graph Inspection
# ─────────────────────────────────────────────

@app.get("/graph")
def get_graph():
    return graph.serialize_graph()

@app.get("/graph/connectivity")
def get_connectivity(source: str):
    if source not in graph.nodes:
        raise HTTPException(status_code=404, detail=f"Node '{source}' not found")
    result = graph.dfs_reachable(source)
    result["total_nodes"] = len(graph.nodes)
    result["all_reachable"] = result["count"] == len(graph.nodes)
    return result


# ─────────────────────────────────────────────
#  Graph Mutations
# ─────────────────────────────────────────────

@app.post("/graph/custom")
def load_custom(req: CustomGraphRequest):
    graph.clear()
    for n in req.nodes:
        graph.add_node(n["id"], n.get("x", 0), n.get("y", 0), n.get("label", n["id"]))
    for edge in req.edges:
        u, v, w = edge[0], edge[1], edge[2] if len(edge) > 2 else 1.0
        graph.add_edge(str(u), str(v), float(w))
    graph.build_union_find()
    return {"message": "Custom graph loaded", "nodes": len(graph.nodes)}

@app.post("/graph/node")
def add_node(req: NodeRequest):
    graph.add_node(req.id, req.x, req.y, req.label)
    return {"message": f"Node '{req.id}' added"}

@app.post("/graph/edge")
def add_edge(req: EdgeRequest):
    if req.source not in graph.nodes:
        raise HTTPException(status_code=404, detail=f"Node '{req.source}' not found")
    if req.target not in graph.nodes:
        raise HTTPException(status_code=404, detail=f"Node '{req.target}' not found")
    graph.add_edge(req.source, req.target, req.weight)
    return {"message": f"Edge {req.source}↔{req.target} added with weight {req.weight}"}

@app.post("/graph/closure")
def toggle_closure(req: ClosureRequest):
    if req.source not in graph.nodes or req.target not in graph.nodes:
        raise HTTPException(status_code=404, detail="One or both nodes not found")
    if req.close:
        graph.close_edge(req.source, req.target)
        action = "closed"
    else:
        graph.open_edge(req.source, req.target)
        action = "opened"
    return {"message": f"Edge {req.source}↔{req.target} {action}"}

@app.post("/graph/reset-closures")
def reset_closures():
    graph.reset_closures()
    return {"message": "All road closures cleared"}


# ─────────────────────────────────────────────
#  Routing Algorithms
# ─────────────────────────────────────────────

def _validate_route(src: str, dst: str):
    if src not in graph.nodes:
        raise HTTPException(status_code=404, detail=f"Source node '{src}' not found")
    if dst not in graph.nodes:
        raise HTTPException(status_code=404, detail=f"Destination node '{dst}' not found")
    if src == dst:
        raise HTTPException(status_code=400, detail="Source and destination cannot be the same")

@app.post("/route/dijkstra")
def route_dijkstra(req: RouteRequest):
    _validate_route(req.source, req.destination)
    result = graph.dijkstra(req.source, req.destination)
    if not result["found"]:
        raise HTTPException(status_code=404, detail="No path found (graph may be disconnected due to closures)")
    return result

@app.post("/route/astar")
def route_astar(req: RouteRequest):
    _validate_route(req.source, req.destination)
    result = graph.astar(req.source, req.destination)
    if not result["found"]:
        raise HTTPException(status_code=404, detail="No path found (graph may be disconnected due to closures)")
    return result

@app.post("/route/bfs")
def route_bfs(req: RouteRequest):
    _validate_route(req.source, req.destination)
    result = graph.bfs(req.source, req.destination)
    if not result["found"]:
        raise HTTPException(status_code=404, detail="No path found (graph may be disconnected due to closures)")
    return result

@app.post("/route/alternatives")
def route_alternatives(req: AlternativesRequest):
    _validate_route(req.source, req.destination)
    k = max(1, min(req.k, 5))
    routes = graph.yen_k_shortest(req.source, req.destination, k)
    if not routes:
        raise HTTPException(status_code=404, detail="No routes found")
    return {"routes": routes, "count": len(routes)}


# ─────────────────────────────────────────────
#  50k-Node Benchmark
# ─────────────────────────────────────────────

@app.post("/benchmark/run")
def run_benchmark(req: BenchmarkRequest):
    n = min(req.n, 100000)
    src, dst = str(req.source), str(req.destination)

    t0 = time.perf_counter()
    nodes, edges = generate_benchmark_graph(n)
    gen_time = (time.perf_counter() - t0) * 1000

    bench_graph = Graph()
    bench_graph.load_from_preset(nodes, edges)

    if src not in bench_graph.nodes or dst not in bench_graph.nodes:
        raise HTTPException(status_code=400, detail="Source or destination out of range")

    if req.algorithm == "astar":
        result = bench_graph.astar(src, dst)
    elif req.algorithm == "bfs":
        result = bench_graph.bfs(src, dst)
    else:
        result = bench_graph.dijkstra(src, dst)

    return {
        "benchmark": {
            "node_count": n,
            "edge_count": len(edges),
            "algorithm": result.get("algorithm"),
            "graph_generation_ms": round(gen_time, 2),
            "computation_ms": result.get("time_ms"),
            "nodes_explored": result.get("nodes_explored"),
            "path_length": len(result.get("path", [])),
            "total_weight": result.get("total_weight"),
            "found": result.get("found"),
        }
    }
