import argparse
from pathlib import Path

from orrery.env_check import env_check


def main():
    parser = argparse.ArgumentParser(prog="orrery")
    commands = parser.add_subparsers(dest="command", required=True)
    environment = commands.add_parser(
        "env-check", help="run G0 and write Markdown and JSON reports"
    )
    environment.add_argument("--report", type=Path, required=True)
    environment.add_argument(
        "--kaggle-results",
        type=Path,
        default=Path("reports/g0/kaggle-results.json"),
        help="JSON output pasted from the Kaggle notebook",
    )
    args = parser.parse_args()
    return env_check(args.report, args.kaggle_results)


if __name__ == "__main__":
    raise SystemExit(main())
