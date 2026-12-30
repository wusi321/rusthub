"""Collector CLI.

Run from the repository root:

    python -m collector.main seed
    python -m collector.main discover
    python -m collector.main update
    python -m collector.main review list
    python -m collector.main review approve <id>
    python -m collector.main review reject <id>
    python -m collector.main publish
    python -m collector.main validate [--data-dir PATH]
"""
from __future__ import annotations

import argparse
import asyncio
import logging
import sys
from pathlib import Path

from .publisher import load_candidates, publish_approved, write_candidates
from .scheduler import run_discover, run_seed, run_update
from .storage import CollectorError, DataPaths
from .validator import validate_data


def _add_data_dir(parser: argparse.ArgumentParser) -> None:
    parser.add_argument("--data-dir", type=Path, default=None,
                        help="data directory (default: <repo>/data)")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="collector", description="RustRadar data collector")
    _add_data_dir(parser)
    sub = parser.add_subparsers(dest="command", required=True)

    p = sub.add_parser("seed", help="fetch seed list into published data")
    p.add_argument("--only-new", action="store_true",
                   help="only fetch seeds not yet published (keep existing as-is)")
    _add_data_dir(p)
    p = sub.add_parser("discover", help="search GitHub for new candidates (pending queue)")
    _add_data_dir(p)
    p = sub.add_parser("update", help="refresh published projects + history snapshot + statistics")
    _add_data_dir(p)
    p = sub.add_parser("publish", help="merge approved candidates into published data")
    _add_data_dir(p)
    p = sub.add_parser("validate", help="validate all JSON under the data directory")
    _add_data_dir(p)

    review = sub.add_parser("review", help="inspect/decide pending candidates")
    _add_data_dir(review)
    review_sub = review.add_subparsers(dest="review_command", required=True)
    p = review_sub.add_parser("list", help="list pending candidates")
    _add_data_dir(p)
    for action in ("approve", "reject"):
        p = review_sub.add_parser(action, help=f"{action} a candidate by id")
        p.add_argument("id", help="candidate id (see `review list`)")
        _add_data_dir(p)
    return parser


def _paths(args: argparse.Namespace) -> DataPaths:
    data_dir = getattr(args, "data_dir", None)
    return DataPaths(data_dir) if data_dir else DataPaths.default()


def _review(args: argparse.Namespace, paths: DataPaths) -> int:
    candidates = load_candidates(paths)
    if args.review_command == "list":
        if not candidates:
            print("No pending candidates. Run `discover` to search for new projects.")
            return 0
        for c in candidates:
            cats = ",".join(c.category) or "uncategorized"
            print(f"{c.id:<28} {c.review_status:<12} ★{c.stars:<7} [{cats}] {c.full_name} — {c.description[:80]}")
        print(f"\n{len(candidates)} candidate(s). Approve with: "
              f"python -m collector.main review approve <id>")
        return 0

    target = next((c for c in candidates if c.id == args.id), None)
    if target is None:
        print(f"error: no candidate with id {args.id!r} "
              f"(run `review list` to see ids)", file=sys.stderr)
        return 1
    target.review_status = "approved" if args.review_command == "approve" else "rejected"
    write_candidates(paths, candidates)
    print(f"{target.id} ({target.full_name}) -> {target.review_status}")
    if target.review_status == "approved":
        print("Run `python -m collector.main publish` to merge it into published data.")
    return 0


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    args = build_parser().parse_args(argv)
    paths = _paths(args)
    try:
        if args.command == "seed":
            count, errors = asyncio.run(
                run_seed(paths, only_new=getattr(args, "only_new", False)))
            print(f"Seeded {count} published project(s) into {paths.projects}")
            for e in errors:
                print(f"warning: {e}", file=sys.stderr)
            return 0
        if args.command == "discover":
            count = asyncio.run(run_discover(paths))
            print(f"Discovered {count} new candidate(s) -> {paths.candidates}")
            print("Review them with: python -m collector.main review list")
            return 0
        if args.command == "update":
            count, errors = asyncio.run(run_update(paths))
            print(f"Updated {count} project(s); history snapshot + statistics refreshed.")
            for e in errors:
                print(f"warning: {e} (old data kept)", file=sys.stderr)
            return 0
        if args.command == "publish":
            published, remaining = publish_approved(paths)
            print(f"Published {published} approved candidate(s); {remaining} still pending.")
            return 0
        if args.command == "validate":
            errors = validate_data(paths)
            if errors:
                print(f"Validation FAILED with {len(errors)} problem(s):", file=sys.stderr)
                for e in errors:
                    print(f"  - {e}", file=sys.stderr)
                return 1
            print(f"Validation OK: all JSON under {paths.root} is consistent.")
            return 0
        if args.command == "review":
            return _review(args, paths)
    except CollectorError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    return 2  # unreachable: argparse enforces a known command


if __name__ == "__main__":
    raise SystemExit(main())
