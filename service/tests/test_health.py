from fastapi.testclient import TestClient

from service.gateway.main import app


def test_health():
    with TestClient(app) as client:
        response = client.get("/health")

    assert [route.path for route in app.routes] == ["/health"]
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    assert response.headers["Cache-Control"] == "no-store"
