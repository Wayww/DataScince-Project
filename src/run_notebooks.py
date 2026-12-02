"""Run each project notebook in its own fresh kernel."""

import argparse
import sys
from pathlib import Path

import nbformat
from nbclient import NotebookClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.paths import ROOT

NOTEBOOKS = ("01_clean.ipynb", "02_eda.ipynb", "03_model.ipynb")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--save-notebooks", action="store_true", help="Save notebook outputs after execution.")
    args = parser.parse_args()

    for name in NOTEBOOKS:
        path = ROOT / "notebooks" / name
        print(f"Running {name}", flush=True)
        notebook = nbformat.read(path, as_version=4)
        NotebookClient(notebook, timeout=1200, resources={"metadata": {"path": str(ROOT)}}).execute()
        if args.save_notebooks:
            nbformat.write(notebook, path)
    print("Completed all three stages.", flush=True)


if __name__ == "__main__":
    main()
