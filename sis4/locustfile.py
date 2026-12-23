"""
locustfile.py - one virtual user hitting the practice target.

Run it:
    locust -f locustfile.py --host http://127.0.0.1:8000
Then open http://localhost:8089
"""
from locust import HttpUser, between, task


class PracticeUser(HttpUser):
    # Think time: a real user pauses between actions. Without this, one
    # virtual user generates the load of about twenty real ones.
    wait_time = between(0.5, 1.5)

    @task(6)
    def list_items(self):
        # name= groups requests in the report. Without it, parameterised
        # URLs produce thousands of separate rows.
        self.client.get("/items", name="GET /items")

    @task(3)
    def view_item(self):
        self.client.get("/items/42", name="GET /items/[id]")

    @task(1)
    def search(self):
        self.client.get("/search?q=book", name="GET /search")
