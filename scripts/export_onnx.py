import json
import os
import shutil
import numpy as np
import torch
import timm
import onnx
import onnxruntime as ort


def main():
    ckpt_path = os.path.join("FruitClassifier_Model", "best_fruit_model.pth")
    classes_src = os.path.join("FruitClassifier_Model", "classes.json")
    out_dir = os.path.join("public", "models")
    os.makedirs(out_dir, exist_ok=True)
    out_onnx = os.path.join(out_dir, "fruit_classifier.onnx")
    out_classes = os.path.join(out_dir, "classes.json")

    ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=False)
    model_name = ckpt["model_name"]
    classes = ckpt["classes"]
    print(f"Loaded checkpoint: model_name={model_name}, classes={classes}")

    model = timm.create_model(model_name, pretrained=False, num_classes=len(classes))
    model.load_state_dict(ckpt["model_state"], strict=True)
    model.eval()

    data_config = timm.data.resolve_model_data_config(model)
    print("Resolved data_config:", data_config)

    input_size = data_config.get("input_size", (3, 224, 224))
    dummy = torch.randn(1, *input_size, dtype=torch.float32)

    with torch.no_grad():
        pt_out = model(dummy).numpy()

    torch.onnx.export(
        model,
        dummy,
        out_onnx,
        input_names=["input"],
        output_names=["logits"],
        opset_version=17,
        do_constant_folding=True,
        dynamo=False,
    )

    # Guarantee self-contained single-file ONNX (no external .data file)
    ext_data_path = out_onnx + ".data"
    if os.path.exists(ext_data_path):
        onnx_model = onnx.load(out_onnx, load_external_data=True)
        onnx.save_model(onnx_model, out_onnx, save_as_external_data=False)
        if os.path.exists(ext_data_path):
            os.remove(ext_data_path)

    # Double-check no external data references remain
    loaded = onnx.load(out_onnx, load_external_data=False)
    ext_tensors = [
        t.name
        for t in loaded.graph.initializer
        if t.data_location == onnx.TensorProto.EXTERNAL
    ]
    assert len(ext_tensors) == 0, f"Found external tensors: {ext_tensors[:5]}"

    shutil.copyfile(classes_src, out_classes)
    with open(out_classes, "r", encoding="utf-8") as f:
        json_classes = json.load(f)
    assert json_classes == classes, f"Class mismatch: {json_classes} vs {classes}"

    size_bytes = os.path.getsize(out_onnx)
    print(f"Exported self-contained ONNX: {out_onnx} ({size_bytes / (1024 * 1024):.2f} MB)")
    assert size_bytes > 10 * 1024 * 1024, f"Unexpectedly small ONNX size: {size_bytes}"

    session = ort.InferenceSession(out_onnx, providers=["CPUExecutionProvider"])
    ort_out = session.run(["logits"], {"input": dummy.numpy()})[0]
    max_diff = float(np.max(np.abs(ort_out - pt_out)))
    print(f"Max abs diff (PyTorch vs ONNX Runtime): {max_diff:.2e}")
    assert max_diff < 1e-4, f"Parity check failed: {max_diff}"
    print("Verification PASSED.")


if __name__ == "__main__":
    main()
