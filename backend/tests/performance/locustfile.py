from locust import HttpUser, task, between

class KebabUser(HttpUser):
    # Czas oczekiwania między zadaniami (symulacja czytania/przeglądania przez użytkownika)
    # Użytkownik czeka od 1 do 3 sekund między akcjami.
    wait_time = between(1, 3)

    @task(3)
    def get_all_kebab_points(self):
        """
        Symulacja wejścia na stronę główną lub listę kebabów.
        Waga 3 oznacza, że to zadanie będzie wykonywane 3 razy częściej niż zadania z wagą 1.
        """
        self.client.get("/kebab_points/")

    @task(2)
    def get_kebab_details(self):
        """
        Symulacja wejścia w szczegóły konkretnego kebaba.
        Używamy ID=1 jako przykładu (zakładając, że dane testowe istnieją).
        W prawdziwym teście można losować ID z listy pobranej wcześniej.
        """
        kebab_id = 1
        self.client.get(f"/kebab_points/{kebab_id}/details")

    @task(1)
    def get_kebab_reviews(self):
        """
        Symulacja sprawdzenia opinii o kebabie.
        """
        kebab_id = 1
        self.client.get(f"/kebab_points/{kebab_id}/reviews")
