import json
import os
import shutil
import stat
import subprocess
import sys
import tomllib
from datetime import UTC, datetime
from pathlib import Path

from orrery.cuda_probe import INPUT_SHAPE, MODEL, SEED, cuda_probe

ROOT = Path(__file__).resolve().parents[1]
DATA_ROOT = Path("D:/garima-data")
DATA_FOLDERS = ("raw", "prepared", "models", "india-set")
MIN_FREE_BYTES = 15 * 10**9


def check(status, summary, *, reason=None, needed=None, **metrics):
    result = {"status": status, "summary": summary, "reason": reason, "metrics": metrics}
    if needed is not None:
        result["needed"] = needed
    return result


def local_cuda_check():
    result = cuda_probe()
    if result["status"] == "unmeasured":
        return check(
            "unmeasured",
            "The local CUDA libraries could not be imported.",
            reason="missing-input",
            needed="Install the locked CUDA extra with uv sync --locked --extra cuda.",
            probe=result,
        )
    if result["status"] != "pass":
        return check(
            "fail", "The local CUDA forward pass failed.", reason=result["reason"], probe=result
        )
    gpu = result["devices"][result["device_index"]]["name"]
    if "GTX 1650" not in gpu:
        return check(
            "fail",
            "The forward pass ran on a different GPU.",
            reason="wrong-local-gpu",
            probe=result,
        )
    return check("pass", "EfficientNet-B4 completed on the GTX 1650.", probe=result)


def kaggle_accelerator(probe):
    devices = probe.get("devices", [])
    if not isinstance(devices, list) or not all(isinstance(device, dict) for device in devices):
        return None
    names = [device.get("name", "") for device in devices]
    if probe.get("gpu_count") != len(names) or not all(isinstance(name, str) for name in names):
        return None
    if len(names) == 1 and "P100" in names[0]:
        return "P100"
    if len(names) == 2 and all("T4" in name.split() for name in names):
        return "T4 x2"
    return None


def valid_kaggle_pass(probe):
    return (
        kaggle_accelerator(probe) is not None
        and probe.get("model") == MODEL
        and "weights" in probe
        and probe["weights"] is None
        and probe.get("dtype") == "float32"
        and probe.get("seed") == SEED
        and probe.get("input_shape") == list(INPUT_SHAPE)
        and probe.get("device_index") == 0
        and probe.get("output_shape") == [1, 1000]
        and all(
            probe.get(field) is True
            for field in ("cuda_available", "output_on_cuda", "output_finite")
        )
        and isinstance(probe.get("versions"), dict)
        and all(
            probe["versions"].get(field) for field in ("python", "torch", "torchvision", "cuda")
        )
    )


def kaggle_check(path):
    needed = "Run the S1 Kaggle notebook on a P100 or T4 x2 and paste its JSON result."
    try:
        data = json.loads(path.read_text(encoding="utf-8-sig"))
    except OSError, ValueError:
        return check(
            "unmeasured",
            "No readable Kaggle JSON was supplied.",
            reason="missing-input",
            needed=needed,
        )

    runs = data if isinstance(data, list) else [data]
    if not runs or any(
        not isinstance(run, dict)
        or run.get("schema") != 1
        or run.get("where") != "kaggle"
        or run.get("status") not in ("pass", "fail", "unmeasured")
        or (run["status"] == "pass" and not valid_kaggle_pass(run))
        for run in runs
    ):
        return check(
            "unmeasured",
            "The pasted record does not match the S1 notebook output.",
            reason="missing-input",
            needed=needed,
        )

    evidence = [
        {
            **{
                key: run[key]
                for key in (
                    "status",
                    "measured_at_utc",
                    "versions",
                    "gpu_count",
                    "devices",
                    "first_ms",
                    "median_ms",
                    "p95_ms",
                    "peak_allocated_mib",
                    "peak_reserved_mib",
                    "gpu_hours",
                    "disk",
                    "published_saved_output_gb",
                )
                if key in run
            },
            "accelerator": kaggle_accelerator(run),
        }
        for run in runs
    ]
    passing = [run["accelerator"] for run in evidence if run["status"] == "pass"]
    if passing:
        return check(
            "pass",
            f"Pasted notebook evidence records a pass on {', '.join(passing)}.",
            runs=evidence,
        )
    if any(run["status"] == "fail" for run in runs):
        return check(
            "fail",
            "The pasted notebook evidence records a failed forward pass.",
            reason="kaggle-forward-failed",
            runs=evidence,
        )
    return check(
        "unmeasured",
        "The pasted notebook evidence contains no completed CUDA check.",
        reason="missing-input",
        needed=needed,
        runs=evidence,
    )


def c_free_bytes():
    if sys.platform != "win32":
        return None
    try:
        return shutil.disk_usage("C:/").free
    except OSError:
        return None


def storage_check(free_before, free_after):
    folders = {}
    if sys.platform == "win32":
        for name in DATA_FOLDERS:
            try:
                path = DATA_ROOT / name
                exists = stat.S_ISDIR(path.stat().st_mode)
                folders[name] = {
                    "exists": exists,
                    "empty": not any(path.iterdir()) if exists else None,
                }
            except FileNotFoundError, NotADirectoryError:
                folders[name] = {"exists": False, "empty": None}
            except OSError:
                folders[name] = {"exists": None, "empty": None}

    metrics = {
        "c_free_before_bytes": free_before,
        "c_free_after_bytes": free_after,
        "d_folders": folders,
    }
    if any(free is not None and free < MIN_FREE_BYTES for free in (free_before, free_after)):
        return check("fail", "C: has less than 15 GB free.", reason="low-disk-space", **metrics)
    if any(folder["exists"] is False for folder in folders.values()):
        return check(
            "fail", "A required D: folder is missing.", reason="missing-d-folder", **metrics
        )
    if (
        free_before is None
        or free_after is None
        or not folders
        or any(folder["exists"] is None for folder in folders.values())
    ):
        return check(
            "unmeasured",
            "The Windows drive checks could not complete.",
            reason="missing-input",
            needed="Run on Windows with access to C: and D:.",
            **metrics,
        )
    return check("pass", "The four D: folders exist and C: kept at least 15 GB free.", **metrics)


def app_check(free_before):
    if free_before is not None and free_before < MIN_FREE_BYTES + 10**9:
        return check(
            "unmeasured",
            "The build was skipped to preserve C: headroom.",
            reason="missing-input",
            needed="Free space for the build and retry.",
        )
    npm = shutil.which("npm.cmd" if sys.platform == "win32" else "npm")
    node = shutil.which("node")
    app = ROOT / "app"
    if npm is None or node is None or not (app / "node_modules/next/package.json").is_file():
        return check(
            "unmeasured",
            "Node, npm or locked app dependencies are missing.",
            reason="missing-input",
            needed="Install Node and run npm --prefix app ci.",
        )
    try:
        node_version = subprocess.check_output([node, "--version"], text=True, timeout=10).strip()
        npm_version = subprocess.check_output([npm, "--version"], text=True, timeout=10).strip()
        next_version = json.loads((app / "node_modules/next/package.json").read_text())["version"]
        completed = subprocess.run(
            [npm, "run", "build"],
            cwd=app,
            env={**os.environ, "NEXT_TELEMETRY_DISABLED": "1"},
            stdout=sys.stderr,
            timeout=300,
            check=False,
        )
    except OSError, subprocess.SubprocessError, ValueError, KeyError:
        return check(
            "fail",
            "npm run build could not complete.",
            reason="build-execution-failed",
        )
    pages = (
        "index.html",
        "hi/index.html",
        "manifest.webmanifest",
        "sw.js",
        "icon-192.png",
        "icon-512.png",
    )
    built = completed.returncode == 0 and all((app / "out" / page).is_file() for page in pages)
    return check(
        "pass" if built else "fail",
        "The English and Hindi pages and PWA shell built." if built else "The PWA build failed.",
        reason=None if built else "app-build-failed",
        node=node_version,
        npm=npm_version,
        next=next_version,
        exit_code=completed.returncode,
    )


def markdown(report):
    status = "[unmeasured]" if report["status"] == "unmeasured" else report["status"].upper()
    lines = [
        "# G0 — Toolchain and storage",
        "",
        f"**Status:** {status}",
        "",
        f"- Check: `{report['check']}`",
        f"- Commit: `{report['commit']}`",
        f"- Run (UTC): {report['started_at']} to {report['finished_at']}",
        f"- Compute: {report['compute']['where']}, {report['compute']['gpu'] or '[unmeasured]'}",
        f"- Local probe GPU hours (elapsed): {report['compute']['gpu_hours'] or '[unmeasured]'}",
        f"- Seed: `{report['seed']}`",
        "- Data manifests: none. The probe uses only a random in-memory tensor.",
        "",
        "| G0 item | Status | Evidence |",
        "|---|---|---|",
    ]
    for name, item in report["metrics"].items():
        result = "[unmeasured]" if item["status"] == "unmeasured" else item["status"].upper()
        lines.append(f"| {name} | {result} | {item['summary']} |")

    probe = report["metrics"]["1. Local CUDA"]["metrics"]["probe"]
    versions = ", ".join(
        f"{key} {value}" for key, value in report["versions"].items() if value is not None
    )
    lines.extend(["", f"- Versions: {versions}."])
    if probe.get("output_on_cuda"):
        lines.append(
            f"- [observed] First forward {probe['first_ms']} ms. After {probe['warmup_runs']} "
            f"warm-ups, median {probe['median_ms']} ms and p95 {probe['p95_ms']} ms over "
            f"{probe['timed_runs']} forwards. Peak PyTorch allocation "
            f"{probe['peak_allocated_mib']} MiB and reservation {probe['peak_reserved_mib']} MiB."
        )
    storage = report["metrics"]["3. Storage"]["metrics"]
    for phase in ("before", "after"):
        free = storage[f"c_free_{phase}_bytes"]
        if free is not None:
            lines.append(f"- [observed] C: free {phase} the build: {free / 10**9:.2f} GB.")
    if storage["d_folders"] and all(folder["empty"] for folder in storage["d_folders"].values()):
        lines.append("- [observed] All four required D: folders were empty at check time.")
    lines.extend(["", "Reproduce with `orrery env-check --report reports/g0/G0.md`."])
    if "needed" in report:
        lines.extend(["", "### Evidence needed", ""])
        lines.extend(f"- {item}" for item in report["needed"])
    return "\n".join([*lines, ""])


def env_check(report_path, kaggle_path):
    started = datetime.now(UTC)
    project = tomllib.loads((ROOT / "pyproject.toml").read_text(encoding="utf-8"))["project"]
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    local = local_cuda_check()
    kaggle = kaggle_check(kaggle_path)
    free_before = c_free_bytes()
    app = app_check(free_before)
    storage = storage_check(free_before, c_free_bytes())
    checks = dict(
        zip(
            ("1. Local CUDA", "2. Kaggle CUDA", "3. Storage", "4. PWA build"),
            (local, kaggle, storage, app),
            strict=True,
        )
    )
    failures = [name for name, item in checks.items() if item["status"] == "fail"]
    pending = [item for item in checks.values() if item["status"] == "unmeasured"]
    status = "fail" if failures else "unmeasured" if pending else "pass"
    probe = local["metrics"]["probe"]
    report = {
        "gate": "G0",
        "check": "C-EN1",
        "status": status,
        "reason": checks[failures[0]]["reason"]
        if failures
        else pending[0]["reason"]
        if pending
        else None,
        "commit": commit,
        "versions": {
            "release": project["version"],
            **probe["versions"],
            **{key: app["metrics"].get(key) for key in ("node", "npm", "next")},
        },
        "data": {"suite": "random-tensor", "manifests": {}},
        "compute": {
            "where": "local",
            "gpu": next(iter(probe["devices"]), {}).get("name"),
            "gpu_hours": probe.get("gpu_hours"),
        },
        "seed": SEED,
        "metrics": checks,
        "confidence_intervals": {},
        "thresholds": {"min_c_free_bytes": MIN_FREE_BYTES, "input_shape": list(INPUT_SHAPE)},
        "failures": failures,
        "started_at": started.isoformat(timespec="seconds"),
        "finished_at": datetime.now(UTC).isoformat(timespec="seconds"),
    }
    if pending:
        report["needed"] = [item["needed"] for item in pending]

    report_path.parent.mkdir(parents=True, exist_ok=True)
    json_path = report_path.with_name(f"C-EN1-{project['version']}.json")
    json_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    report_path.write_text(markdown(report), encoding="utf-8")
    print(f"G0 {status}. Reports written to {report_path} and {json_path}.")
    return {"pass": 0, "fail": 1, "unmeasured": 2}[status]
