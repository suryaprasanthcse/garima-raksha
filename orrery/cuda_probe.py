"""Run the S1 benchmark using one CUDA device and only synthetic tensors."""

import math
import platform
import shutil
import subprocess
from statistics import median
from time import perf_counter

SEED = 20261207
MODEL = "efficientnet_b4"
INPUT_SHAPE = (1, 3, 380, 380)
WARMUP_RUNS = 3
TIMED_RUNS = 10
MIB = 1024**2


def driver_version():
    executable = shutil.which("nvidia-smi")
    if executable is None:
        return None
    try:
        output = subprocess.check_output(
            [executable, "--query-gpu=driver_version", "--format=csv,noheader"],
            text=True,
            stderr=subprocess.DEVNULL,
            timeout=10,
        )
    except (OSError, subprocess.SubprocessError):
        return None
    return next(iter(output.splitlines()), None)


def cuda_probe():
    started = perf_counter()
    result = {
        "status": "unmeasured",
        "reason": "missing-input",
        "versions": {"python": platform.python_version(), "driver": driver_version()},
        "seed": SEED,
        "model": MODEL,
        "weights": None,
        "dtype": "float32",
        "input_shape": list(INPUT_SHAPE),
        "gpu_count": 0,
        "devices": [],
    }
    try:
        import torch
        import torchvision
    except ImportError:
        return result
    except (OSError, RuntimeError) as exc:
        return {**result, "status": "fail", "reason": type(exc).__name__}

    result["versions"].update(
        torch=str(torch.__version__),
        torchvision=str(torchvision.__version__),
        cuda=torch.version.cuda,
    )
    try:
        result["cuda_available"] = torch.cuda.is_available()
        if not result["cuda_available"]:
            return {**result, "status": "fail", "reason": "cuda-unavailable"}

        result["versions"]["cudnn"] = torch.backends.cudnn.version()
        result["gpu_count"] = torch.cuda.device_count()
        for index in range(result["gpu_count"]):
            properties = torch.cuda.get_device_properties(index)
            result["devices"].append(
                {
                    "name": properties.name,
                    "total_mib": round(properties.total_memory / MIB, 2),
                    "compute_capability": f"{properties.major}.{properties.minor}",
                }
            )

        torch.manual_seed(SEED)
        device = torch.device("cuda:0")
        model = torchvision.models.efficientnet_b4(weights=None).eval().to(device, torch.float32)
        inputs = torch.rand(INPUT_SHAPE, dtype=torch.float32, device=device)
        torch.cuda.synchronize(device)
        torch.cuda.reset_peak_memory_stats(device)

        def forward():
            start = perf_counter()
            output = model(inputs)
            torch.cuda.synchronize(device)
            return output, (perf_counter() - start) * 1000

        with torch.inference_mode():
            output, first_ms = forward()
            for _ in range(WARMUP_RUNS - 1):
                output, _ = forward()
            timings = []
            for _ in range(TIMED_RUNS):
                output, latency_ms = forward()
                timings.append(latency_ms)
            peak_allocated = torch.cuda.max_memory_allocated(device) / MIB
            peak_reserved = torch.cuda.max_memory_reserved(device) / MIB
            finite = bool(torch.isfinite(output).all().item())

        passed = output.is_cuda and list(output.shape) == [1, 1000] and finite
        result.update(
            status="pass" if passed else "fail",
            reason=None if passed else "invalid-output",
            device_index=0,
            output_shape=list(output.shape),
            output_finite=finite,
            output_on_cuda=output.is_cuda,
            warmup_runs=WARMUP_RUNS,
            timed_runs=TIMED_RUNS,
            first_ms=round(first_ms, 3),
            median_ms=round(median(timings), 3),
            p95_ms=round(sorted(timings)[math.ceil(0.95 * TIMED_RUNS) - 1], 3),
            peak_allocated_mib=round(peak_allocated, 2),
            peak_reserved_mib=round(peak_reserved, 2),
        )
    except (OSError, RuntimeError, ValueError) as exc:
        result.update(status="fail", reason=type(exc).__name__)
    result["gpu_hours"] = round((perf_counter() - started) / 3600, 8)
    return result
