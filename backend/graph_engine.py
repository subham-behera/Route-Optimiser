"""
graph_engine.py — Core DSA implementation for the Route Optimiser

Algorithms:
  - Dijkstra's Algorithm (min-heap priority queue)
  - A* Search (Euclidean heuristic using node coordinates)
  - BFS — unweighted shortest path
  - DFS — full graph traversal / connectivity
  - Yen's K-Shortest Paths — top-k alternative routes
  - UnionFind — dynamic connectivity after road closures
"""

import heapq
import math
import time
from typing import Optional


# ─────────────────────────────────────────────
#  Union-Find (Disjoint Set Union)
# ─────────────────────────────────────────────

class UnionFind:
    def __init__(self, nodes: list[str]):
        self.parent = {n: n for n in nodes}
        self.rank   = {n: 0 for n in nodes}
        self.count  = len(nodes)

    def find(self, x: str) -> str:
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])  # path compression
        return self.parent[x]

    def union(self, x: str, y: str) -> bool:
        px, py = self.find(x), self.find(y)
        if px == py:
            return False
        if self.rank[px] < self.rank[py]:
            px, py = py, px
        self.parent[py] = px
        if self.rank[px] == self.rank[py]:
            self.rank[px] += 1
        self.count -= 1
        return True

    def connected(self, x: str, y: str) -> bool:
        return self.find(x) == self.find(y)

    def component_count(self) -> int:
        return self.count


# ─────────────────────────────────────────────
#  Graph
# ─────────────────────────────────────────────

class Graph:
    def __init__(self):
        self.nodes: dict[str, dict] = {}          # id → {x, y, label}
        self.adj:   dict[str, list] = {}          # id → [(neighbor, weight)]
        self.closed_edges: set[tuple] = set()     # frozenset({u, v})
        self.uf: Optional[UnionFind] = None

    # ── Build ──────────────────────────────────

    def clear(self):
        self.nodes.clear()
        self.adj.clear()
        self.closed_edges.clear()
        self.uf = None

    def add_node(self, node_id: str, x: float, y: float, label: str = ""):
        self.nodes[node_id] = {"id": node_id, "x": x, "y": y, "label": label or node_id}
        if node_id not in self.adj:
            self.adj[node_id] = []

    def add_edge(self, u: str, v: str, weight: float):
        if u not in self.adj: self.adj[u] = []
        if v not in self.adj: self.adj[v] = []
        self.adj[u].append((v, weight))
        self.adj[v].append((u, weight))

    def build_union_find(self):
        self.uf = UnionFind(list(self.nodes.keys()))
        for u in self.adj:
            for v, _ in self.adj[u]:
                self.uf.union(u, v)

    def load_from_preset(self, nodes: list[dict], edges: list[tuple]):
        self.clear()
        for n in nodes:
            self.add_node(n["id"], n["x"], n["y"], n.get("label", n["id"]))
        for u, v, w in edges:
            self.add_edge(u, v, w)
        self.build_union_find()

    # ── Road Closures ──────────────────────────

    def close_edge(self, u: str, v: str):
        self.closed_edges.add(frozenset({u, v}))

    def open_edge(self, u: str, v: str):
        self.closed_edges.discard(frozenset({u, v}))

    def is_closed(self, u: str, v: str) -> bool:
        return frozenset({u, v}) in self.closed_edges

    def reset_closures(self):
        self.closed_edges.clear()

    def effective_neighbors(self, node: str) -> list[tuple]:
        return [
            (v, w) for v, w in self.adj.get(node, [])
            if not self.is_closed(node, v)
        ]

    # ── Heuristic for A* ──────────────────────

    def _heuristic(self, a: str, b: str) -> float:
        ax, ay = self.nodes[a]["x"], self.nodes[a]["y"]
        bx, by = self.nodes[b]["x"], self.nodes[b]["y"]
        return math.sqrt((ax - bx)**2 + (ay - by)**2) / 40  # scale to weight units

    # ── Dijkstra ──────────────────────────────

    def dijkstra(self, src: str, dst: str) -> dict:
        start = time.perf_counter()

        dist = {n: float("inf") for n in self.nodes}
        prev = {n: None for n in self.nodes}
        dist[src] = 0
        heap = [(0, src)]
        explored = []

        while heap:
            d, u = heapq.heappop(heap)
            if d > dist[u]:
                continue
            explored.append(u)
            if u == dst:
                break
            for v, w in self.effective_neighbors(u):
                nd = d + w
                if nd < dist[v]:
                    dist[v] = nd
                    prev[v] = u
                    heapq.heappush(heap, (nd, v))

        elapsed = (time.perf_counter() - start) * 1000

        if dist[dst] == float("inf"):
            return {"found": False, "algorithm": "dijkstra", "time_ms": round(elapsed, 3)}

        path = self._reconstruct(prev, src, dst)
        return {
            "found": True,
            "algorithm": "dijkstra",
            "path": path,
            "total_weight": round(dist[dst], 2),
            "nodes_explored": len(explored),
            "time_ms": round(elapsed, 3),
            "complexity": "O((V + E) log V)",
        }

    # ── A* Search ─────────────────────────────

    def astar(self, src: str, dst: str) -> dict:
        start = time.perf_counter()

        g_score = {n: float("inf") for n in self.nodes}
        f_score = {n: float("inf") for n in self.nodes}
        prev    = {n: None for n in self.nodes}
        g_score[src] = 0
        f_score[src] = self._heuristic(src, dst)
        heap = [(f_score[src], src)]
        explored = []
        open_set = {src}

        while heap:
            _, u = heapq.heappop(heap)
            open_set.discard(u)
            explored.append(u)
            if u == dst:
                break
            for v, w in self.effective_neighbors(u):
                tentative_g = g_score[u] + w
                if tentative_g < g_score[v]:
                    g_score[v] = tentative_g
                    f_score[v] = tentative_g + self._heuristic(v, dst)
                    prev[v] = u
                    if v not in open_set:
                        heapq.heappush(heap, (f_score[v], v))
                        open_set.add(v)

        elapsed = (time.perf_counter() - start) * 1000

        if g_score[dst] == float("inf"):
            return {"found": False, "algorithm": "astar", "time_ms": round(elapsed, 3)}

        path = self._reconstruct(prev, src, dst)
        return {
            "found": True,
            "algorithm": "astar",
            "path": path,
            "total_weight": round(g_score[dst], 2),
            "nodes_explored": len(explored),
            "time_ms": round(elapsed, 3),
            "complexity": "O(E log V) with heuristic",
        }

    # ── BFS ───────────────────────────────────

    def bfs(self, src: str, dst: str) -> dict:
        start = time.perf_counter()
        from collections import deque

        visited = {src}
        prev    = {src: None}
        queue   = deque([src])
        explored = []

        while queue:
            u = queue.popleft()
            explored.append(u)
            if u == dst:
                break
            for v, _ in self.effective_neighbors(u):
                if v not in visited:
                    visited.add(v)
                    prev[v] = u
                    queue.append(v)

        elapsed = (time.perf_counter() - start) * 1000

        if dst not in prev:
            return {"found": False, "algorithm": "bfs", "time_ms": round(elapsed, 3)}

        path = self._reconstruct(prev, src, dst)
        # compute weight along BFS path
        total = sum(
            next(w for nb, w in self.effective_neighbors(path[i]) if nb == path[i+1])
            for i in range(len(path) - 1)
        )
        return {
            "found": True,
            "algorithm": "bfs",
            "path": path,
            "total_weight": round(total, 2),
            "nodes_explored": len(explored),
            "time_ms": round(elapsed, 3),
            "complexity": "O(V + E)",
        }

    # ── DFS ───────────────────────────────────

    def dfs_reachable(self, src: str) -> dict:
        start = time.perf_counter()
        visited = set()
        stack = [src]
        order = []

        while stack:
            u = stack.pop()
            if u in visited:
                continue
            visited.add(u)
            order.append(u)
            for v, _ in self.effective_neighbors(u):
                if v not in visited:
                    stack.append(v)

        elapsed = (time.perf_counter() - start) * 1000
        return {
            "reachable": order,
            "count": len(order),
            "time_ms": round(elapsed, 3),
        }

    # ── Yen's K-Shortest Paths ─────────────────

    def yen_k_shortest(self, src: str, dst: str, k: int = 3) -> list[dict]:
        """Yen's algorithm using Dijkstra as the base shortest-path oracle."""

        def _dijkstra_blocked(blocked_nodes: set, blocked_edges: set, override_src: str):
            dist = {n: float("inf") for n in self.nodes if n not in blocked_nodes}
            prev = {n: None for n in dist}
            if override_src not in dist:
                return None, None
            dist[override_src] = 0
            heap = [(0, override_src)]

            while heap:
                d, u = heapq.heappop(heap)
                if d > dist[u]:
                    continue
                if u == dst:
                    break
                for v, w in self.adj.get(u, []):
                    if v in blocked_nodes:
                        continue
                    if frozenset({u, v}) in blocked_edges or self.is_closed(u, v):
                        continue
                    nd = d + w
                    if nd < dist.get(v, float("inf")):
                        dist[v] = nd
                        prev[v] = u
                        heapq.heappush(heap, (nd, v))

            if dist.get(dst, float("inf")) == float("inf"):
                return None, None
            return self._reconstruct(prev, override_src, dst), dist[dst]

        # 1st shortest path
        base = self.dijkstra(src, dst)
        if not base["found"]:
            return []

        A = [{"path": base["path"], "total_weight": base["total_weight"]}]
        B: list[dict] = []

        for ki in range(1, k):
            prev_path = A[ki - 1]["path"]
            for spur_idx in range(len(prev_path) - 1):
                spur_node  = prev_path[spur_idx]
                root_path  = prev_path[:spur_idx + 1]
                blocked_edges: set = set()
                blocked_nodes: set = set()

                for existing in A:
                    ep = existing["path"]
                    if len(ep) > spur_idx and ep[:spur_idx + 1] == root_path:
                        blocked_edges.add(frozenset({ep[spur_idx], ep[spur_idx + 1]}))

                for rn in root_path[:-1]:
                    blocked_nodes.add(rn)

                spur_path, spur_w = _dijkstra_blocked(blocked_nodes, blocked_edges, spur_node)
                if spur_path is None:
                    continue

                total_path = root_path[:-1] + spur_path
                total_w = sum(
                    next((w for nb, w in self.adj.get(total_path[i], []) if nb == total_path[i+1]), 0)
                    for i in range(len(total_path) - 1)
                )
                candidate = {"path": total_path, "total_weight": round(total_w, 2)}
                if candidate not in B:
                    B.append(candidate)

            if not B:
                break
            B.sort(key=lambda x: x["total_weight"])
            A.append(B.pop(0))

        for i, route in enumerate(A):
            route["rank"] = i + 1
            route["label"] = ["Shortest", "Alternative 1", "Alternative 2"][i] if i < 3 else f"Route {i+1}"

        return A

    # ── Connectivity ──────────────────────────

    def is_connected(self) -> bool:
        if self.uf:
            return self.uf.component_count == 1
        if not self.nodes:
            return True
        src = next(iter(self.nodes))
        return len(self.dfs_reachable(src)["reachable"]) == len(self.nodes)

    # ── Helpers ───────────────────────────────

    def _reconstruct(self, prev: dict, src: str, dst: str) -> list[str]:
        path = []
        cur  = dst
        while cur is not None:
            path.append(cur)
            cur = prev.get(cur)
        path.reverse()
        return path if path and path[0] == src else []

    def serialize_graph(self) -> dict:
        edges_list = []
        seen = set()
        for u in self.adj:
            for v, w in self.adj[u]:
                key = tuple(sorted([u, v]))
                if key not in seen:
                    seen.add(key)
                    edges_list.append({
                        "source": u,
                        "target": v,
                        "weight": w,
                        "closed": self.is_closed(u, v),
                    })
        return {
            "nodes": list(self.nodes.values()),
            "edges": edges_list,
        }


# Singleton graph instance (in-memory, no DB)
graph = Graph()
