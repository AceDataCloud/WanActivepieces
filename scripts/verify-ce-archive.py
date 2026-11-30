"""Install the packed candidate in a disposable, unmodified Activepieces CE container."""
import hashlib
from http.client import HTTPException
import json
from pathlib import Path
import secrets
import sys
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = "http://127.0.0.1:39128/api/v1"


def request(path, *, token=None, body=None, content_type="application/json", timeout=180):
    headers = {"Content-Type": content_type}
    if token:
        headers["Authorization"] = "Bearer " + token
    if isinstance(body, dict):
        body = json.dumps(body).encode()
    try:
        with urlopen(Request(BASE + path, data=body, headers=headers), timeout=timeout) as response:
            payload = response.read()
            return response.status, json.loads(payload) if payload else None
    except HTTPError as error:
        raise RuntimeError(f"CE returned HTTP {error.code} for {path.split('?')[0]}") from None


def wait_for_ce():
    for _ in range(90):
        try:
            if request("/flags", timeout=3)[0] == 200:
                return
        except (OSError, HTTPException, RuntimeError, ValueError):
            time.sleep(2)
    raise RuntimeError("Activepieces CE did not become ready")


def archive_request(pack, archive):
    boundary = "ActivepiecesArchive" + secrets.token_hex(16)
    prefix = ("--" + boundary + "\r\n").encode()
    fields = {
        "packageType": "ARCHIVE",
        "scope": "PLATFORM",
        "pieceName": pack["name"],
        "pieceVersion": pack["version"],
    }
    parts = [
        prefix + f'Content-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode()
        for key, value in fields.items()
    ]
    parts.append(prefix + f'Content-Disposition: form-data; name="pieceArchive"; filename="{archive.name}"\r\n'
                 'Content-Type: application/gzip\r\n\r\n'.encode() + archive.read_bytes() + b"\r\n")
    parts.append(("--" + boundary + "--\r\n").encode())
    return b"".join(parts), "multipart/form-data; boundary=" + boundary


def main():
    pack = json.loads(Path(sys.argv[1]).read_text())[0]
    archive = Path(pack["filename"])
    example = json.loads(next(Path("examples").glob("*-quickstart.json")).read_text())
    flow = example["flows"][0]
    wait_for_ce()
    # These are disposable localhost CE administrator credentials.
    status, admin = request("/authentication/sign-up", body={
        "email": "ace-native-fixture@example.com",
        "password": secrets.token_urlsafe(24),
        "firstName": "Ace",
        "lastName": "Fixture",
        "trackEvents": False,
        "newsLetter": False,
    })
    assert status in (200, 201) and admin["platformRole"] == "ADMIN"
    token, project = admin["token"], admin["projectId"]

    trigger_spec = flow["trigger"]["settings"]
    status, _ = request("/pieces", token=token, body={
        "packageType": "REGISTRY", "scope": "PLATFORM",
        "pieceName": trigger_spec["pieceName"], "pieceVersion": trigger_spec["pieceVersion"],
    })
    assert status == 201
    body, content_type = archive_request(pack, archive)
    status, metadata = request("/pieces", token=token, body=body, content_type=content_type)
    assert status == 201 and metadata["name"] == pack["name"] and metadata["version"] == pack["version"]
    assert metadata["minimumSupportedRelease"] == "0.94.0"
    assert "utm_source=activepieces" in json.dumps(metadata["auth"])

    # Check that the native card references a reachable image.
    with urlopen(metadata["logoUrl"], timeout=20) as logo:
        assert logo.status == 200 and logo.read(8) == b"\x89PNG\r\n\x1a\n"

    status, created = request("/flows", token=token, body={
        "projectId": project,
        "displayName": flow["displayName"],
    })
    assert status in (200, 201)
    status, imported = request("/flows/" + created["id"] + "?projectId=" + project, token=token, body={
        "type": "IMPORT_FLOW",
        "request": {key: flow[key] for key in ("displayName", "trigger", "schemaVersion", "notes")},
    })
    assert status == 200
    action = imported["version"]["trigger"]["nextAction"]
    actions = []
    while action:
        settings = action["settings"]
        assert settings["pieceName"] == pack["name"] and settings["pieceVersion"] == pack["version"]
        assert settings["input"]["auth"] == ""
        assert settings["errorHandlingOptions"]["retryOnFailure"]["value"] is False
        if settings["actionName"] == "get_task":
            assert settings["input"]["taskId"] == "{{step_1['output']['task_id']}}"
        actions.append(settings["actionName"])
        action = action.get("nextAction")
    assert set(actions) == set(metadata["actions"])

    receipt = {
        "host": "activepieces/activepieces:0.94.0",
        "package": pack["name"],
        "version": pack["version"],
        "archive_sha256": hashlib.sha256(archive.read_bytes()).hexdigest(),
        "archive_install_http": 201,
        "quickstart_import_http": 200,
        "display_name": metadata["displayName"],
        "actions": actions,
        "connections_empty": True,
        "retries_disabled": True,
        "business_api_requests": 0,
    }
    encoded = json.dumps(receipt, indent=2) + "\n"
    Path(sys.argv[2]).write_text(encoded)
    print(encoded, end="")


if __name__ == "__main__":
    main()
