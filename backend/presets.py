"""
presets.py — Pre-built graph datasets for the Route Optimiser

Graphs include:
  - city_demo: 25-node walkable city demo
  - highway: 20-node highway network
  - grid: 16-node grid layout
  - benchmark_50k: 50,000-node sparse random graph for server-side benchmarking
"""

import random
import math

# ─────────────────────────────────────────────
#  Utility
# ─────────────────────────────────────────────

def euclidean(a, b):
    return round(math.sqrt((a["x"] - b["x"])**2 + (a["y"] - b["y"])**2), 2)


# ─────────────────────────────────────────────
#  City Demo — 25 nodes
# ─────────────────────────────────────────────

CITY_NODES = [
    {"id": "A",  "x": 100, "y": 200, "label": "Central Station"},
    {"id": "B",  "x": 220, "y": 120, "label": "North Market"},
    {"id": "C",  "x": 340, "y": 180, "label": "University"},
    {"id": "D",  "x": 460, "y": 100, "label": "Airport"},
    {"id": "E",  "x": 580, "y": 200, "label": "Tech Park"},
    {"id": "F",  "x": 100, "y": 360, "label": "Old Town"},
    {"id": "G",  "x": 220, "y": 300, "label": "City Hall"},
    {"id": "H",  "x": 340, "y": 320, "label": "Museum"},
    {"id": "I",  "x": 460, "y": 280, "label": "Shopping Mall"},
    {"id": "J",  "x": 580, "y": 360, "label": "Stadium"},
    {"id": "K",  "x": 100, "y": 500, "label": "Harbor"},
    {"id": "L",  "x": 220, "y": 460, "label": "West Bridge"},
    {"id": "M",  "x": 340, "y": 440, "label": "Park"},
    {"id": "N",  "x": 460, "y": 480, "label": "Hospital"},
    {"id": "O",  "x": 580, "y": 500, "label": "East Gate"},
    {"id": "P",  "x": 160, "y": 560, "label": "South Market"},
    {"id": "Q",  "x": 300, "y": 580, "label": "Convention Ctr"},
    {"id": "R",  "x": 440, "y": 560, "label": "Suburbs"},
    {"id": "S",  "x": 580, "y": 600, "label": "Industrial Zone"},
    {"id": "T",  "x": 700, "y": 300, "label": "East Campus"},
    {"id": "U",  "x": 700, "y": 150, "label": "Business District"},
    {"id": "V",  "x": 700, "y": 450, "label": "Riverside"},
    {"id": "W",  "x": 820, "y": 350, "label": "Outskirts"},
    {"id": "X",  "x": 820, "y": 200, "label": "New Town"},
    {"id": "Y",  "x": 820, "y": 500, "label": "Farmlands"},
]

CITY_EDGES = [
    # Core grid connections
    ("A", "B", 4), ("A", "F", 6), ("B", "C", 5), ("B", "G", 4),
    ("C", "D", 5), ("C", "H", 4), ("D", "E", 4), ("D", "I", 6),
    ("E", "J", 5), ("E", "U", 7), ("F", "G", 3), ("F", "K", 5),
    ("G", "H", 4), ("G", "L", 5), ("H", "I", 4), ("H", "M", 3),
    ("I", "J", 3), ("I", "N", 5), ("J", "O", 4), ("J", "T", 6),
    ("K", "L", 4), ("K", "P", 3), ("L", "M", 3), ("L", "Q", 5),
    ("M", "N", 4), ("M", "Q", 4), ("N", "O", 4), ("N", "R", 4),
    ("O", "S", 5), ("O", "V", 6), ("P", "Q", 4), ("Q", "R", 4),
    ("R", "S", 3), ("R", "V", 5), ("S", "Y", 6),
    # Express routes
    ("T", "U", 4), ("T", "V", 5), ("T", "W", 6), ("U", "X", 5),
    ("V", "W", 4), ("V", "Y", 5), ("W", "X", 3), ("W", "Y", 4),
    # Long cross-connections
    ("A", "G", 5), ("E", "T", 5), ("B", "D", 9), ("K", "Q", 7),
    ("C", "I", 7), ("F", "L", 6),
]


# ─────────────────────────────────────────────
#  Highway Network — 20 nodes
# ─────────────────────────────────────────────

HIGHWAY_NODES = [
    {"id": f"H{i}", "x": 80 + (i % 5) * 180, "y": 150 + (i // 5) * 180, "label": f"Junction {i+1}"}
    for i in range(20)
]

HIGHWAY_EDGES = [
    # Horizontal lanes
    ("H0","H1",8),("H1","H2",7),("H2","H3",9),("H3","H4",6),
    ("H5","H6",7),("H6","H7",8),("H7","H8",6),("H8","H9",9),
    ("H10","H11",7),("H11","H12",8),("H12","H13",7),("H13","H14",8),
    ("H15","H16",6),("H16","H17",9),("H17","H18",7),("H18","H19",8),
    # Vertical lanes
    ("H0","H5",10),("H5","H10",9),("H10","H15",11),
    ("H1","H6",8),("H6","H11",10),("H11","H16",9),
    ("H2","H7",9),("H7","H12",8),("H12","H17",10),
    ("H3","H8",10),("H8","H13",9),("H13","H18",8),
    ("H4","H9",8),("H9","H14",11),("H14","H19",9),
    # Diagonal express routes
    ("H0","H6",12),("H4","H8",13),("H15","H11",14),("H19","H13",12),
]


# ─────────────────────────────────────────────
#  Grid Layout — 16 nodes (4×4)
# ─────────────────────────────────────────────

GRID_NODES = [
    {"id": f"G{r}{c}", "x": 150 + c * 200, "y": 150 + r * 180, "label": f"({r},{c})"}
    for r in range(4) for c in range(4)
]

GRID_EDGES = []
for r in range(4):
    for c in range(4):
        nid = f"G{r}{c}"
        if c + 1 < 4:
            GRID_EDGES.append((nid, f"G{r}{c+1}", random.randint(3, 9)))
        if r + 1 < 4:
            GRID_EDGES.append((nid, f"G{r+1}{c}", random.randint(3, 9)))


# ─────────────────────────────────────────────
#  50k Node Benchmark Graph generator
# ─────────────────────────────────────────────

def generate_benchmark_graph(n=50000, avg_degree=4, seed=42):
    """Generate a sparse random graph with n nodes for benchmarking only."""
    random.seed(seed)
    nodes = [{"id": str(i), "x": random.uniform(0, 10000), "y": random.uniform(0, 10000)} for i in range(n)]
    edges = set()
    adj = {str(i): [] for i in range(n)}

    # Ensure connectivity via a spanning chain first
    for i in range(n - 1):
        w = random.randint(1, 20)
        edges.add((str(i), str(i + 1), w))
        adj[str(i)].append(str(i + 1))
        adj[str(i + 1)].append(str(i))

    # Add random extra edges
    extra = n * (avg_degree - 1)
    attempts = 0
    while len(edges) < n - 1 + extra and attempts < extra * 3:
        u = str(random.randint(0, n - 1))
        v = str(random.randint(0, n - 1))
        if u != v and v not in adj[u]:
            w = random.randint(1, 20)
            edges.add((u, v, w))
            adj[u].append(v)
            adj[v].append(u)
        attempts += 1

    return nodes, list(edges)


# ─────────────────────────────────────────────
#  Registry
# ─────────────────────────────────────────────

PRESETS = {
    "city": {
        "name": "City Demo",
        "description": "25-node urban network with labeled landmarks",
        "nodes": CITY_NODES,
        "edges": CITY_EDGES,
    },
    "highway": {
        "name": "Highway Network",
        "description": "20-node expressway grid with high-weight routes",
        "nodes": HIGHWAY_NODES,
        "edges": HIGHWAY_EDGES,
    },
    "grid": {
        "name": "4×4 Grid",
        "description": "Simple 16-node uniform grid",
        "nodes": GRID_NODES,
        "edges": GRID_EDGES,
    },
}
