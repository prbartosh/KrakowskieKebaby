
# KrakowskieKebaby — README (Kotlin + Firebase)

> Witam w kompasie do nauki i implementacji aplikacji mobilnej "Krakowskie Kebaby" do wyszukiwania kebabów, przeglądania menu i wystawiania recenzji.

> Najpierw zrób swój branch w repo!!!!

> Cel tego pliku: pomoc w uporządkowaniu nauki i zrozumieniu struktury aplikacji. (co i dlaczego)

> Jak czytać: polecam najpierw nauczyć się wzorców projektowych i przeczytać słownik z końca pliku żeby ogarniać o czym mowa

> Całość przygotowana z czatemGPT (wykorzystanie ai w projecie xd) - nie koniecznie trzeba się trzymać tego co on wypluł :D

---

#### na starcie pobierz Android Studio i sklonuj tam repozytorium (zaloguj się w trakcie tej czynności do githuba)

## 1) Języki/technologie i ich odpowiedzialności

### Kotlin (Android)

* **UI (frontend):** ekrany, listy, mapa, formularze (Jetpack Compose lub XML).
* **Logika aplikacji:** obsługa akcji użytkownika, walidacje, formatowanie danych, nawigacja.
* **Warstwy MVVM:** `View`, `ViewModel`, `Repository`, modele danych.
* **Integracje:** Google Maps SDK, Fused Location Provider (GPS), Firebase SDK.
* **Testy:** JUnit, instrumented tests.

### Firebase (platforma w chmurze; to nie jest język!)

* **Firestore (DB):** przechowywanie danych (lokale, menu, recenzje, oceny, zdjęcia URL).
* **Auth:** logowanie (Google / e-mail / anonimowe).
* **Storage:** pliki (zdjęcia lokali/dań).
* **Cloud Messaging (opcjonalnie):** powiadomienia push.
* **Analytics/Crashlytics (opcjonalnie):** metryki i błędy.
* **Cloud Functions (opcjonalnie, TypeScript/JavaScript):** logika serwerowa, np. transakcyjne przeliczanie średniej oceny.

> W projekcie **piszemy wyłącznie w Kotlinie** po stronie aplikacji. Firebase udostępnia gotowe SDK – **wywołujemy API**.
> (Cloud Functions to **opcjonalny** komponent serwerowy w TypeScript – użyjemy tylko jeśli będzie potrzebna twarda walidacja po stronie serwera).

---

## 2) Architektura: MVVM — podział i „dlaczego”

### Dlaczego MVVM?

* Rozdziela **UI** od **logiki** i **danych** → łatwiejszy rozwój w 4-osobowym zespole.
* Umożliwia **reaktywny** przepływ danych (LiveData/Flow/State) → UI automatycznie reaguje na zmiany.
* Ułatwia testowanie (ViewModel/Repository testujemy bez UI i bez sieci — przez mocki/stuby).

### Warstwy MVVM (androidowo i praktycznie)

* **Model (M)** — klasy danych i mapowania (np. `Restaurant`, `Review`).
* **View (V)** — widoki/ekrany: Compose (`@Composable`) lub XML + Fragment/Activity. **Brak logiki biznesowej**.
* **ViewModel (VM)** — zarządza stanem ekranu, woła `Repository`, przetwarza dane do UI.
* **Repository** *(pod MVVM, „warstwa danych”)* — abstrakcja nad źródłami danych (Firestore, Storage, lokalny cache). Tu koncentruje się komunikacja z Firebase SDK.

```
UŻYTKOWNIK
   ↓ (klik)
[ View ]      →  tylko renderuje stan
   ↓
[ ViewModel ] →  biznesowa logika ekranu, stan UI
   ↓
[ Repository ]→  dostęp do danych (Firebase, cache)
   ↓
[ Firestore / Auth / Storage ] → dane w chmurze
```

---

## 3) Wzorce projektowe do przyswojenia (wg kategorii z refactoring.guru)

> Poniżej **krótka lista wzorców**. Wszystkie są na stronie **https://refactoring.guru/pl/design-patterns/catalog**

### A) Kreacyjne

* **Singleton** — np. konfiguracja dostępu do `FirebaseFirestore` / `FirebaseAuth` opakowana w jedną klasę serwisu.
* **Builder** — budowanie zapytań do Firestore (warunki, sortowania, limit) w sposób czytelny (łańcuchowo).
* **Factory Method / Abstract Factory (lekko)** — fabryka repozytoriów/dostawców danych dla różnych środowisk (mock vs prod).

### B) Strukturalne

* **Facade** — `FirestoreService` jako prosty interfejs nad złożonym SDK (czytelne metody: `getNearbyRestaurants()`, `addReview(...)`).
* **Adapter** — dopasowanie modeli Firestore → modele domenowe (np. mapowanie dokumentu na `Restaurant`).

### C) Behawioralne

* **Observer** — LiveData/Flow/State w Kotlinie: UI obserwuje stan ViewModelu.
* **Strategy** — różne strategie sortowania/filtracji lokali (odległość, ocena, cena).
* **Command** — akcje użytkownika jako komendy (np. `SubmitReview`, `ToggleFavorite`) łatwe do testowania.
* **Mediator** — ViewModel często działa jak mediator między wieloma źródłami (lokalizacja + Firestore + Auth).
* **State** — reprezentacja stanów ekranu: `Loading / Content / Empty / Error` (ułatwia kod UI).
* **Template Method (opcjonalnie)** — szablon kroków dla typowych zapytań (np. „pobierz → mapuj → emituj”).

---

## 4) Pojęcia, odpowiedzialności i zależności między sekcjami

### 4.1 Model

* **Co to:** „kształt danych” używany w aplikacji (domena).
* **Odpowiedzialności:** definicje pól, ewentualne proste walidacje (np. `rating in 1..5`).
* **Zależności:** brak zależności od Firebase/Android — **czysty Kotlin**.

```kotlin
data class Restaurant(
    val id: String,
    val name: String,
    val lat: Double,
    val lon: Double,
    val ratingAvg: Double,
    val ratingCount: Int,
    val menu: List<MenuItem>,
    val photoUrl: String?
)
```

### 4.2 View (UI)

* **Co to:** warstwa prezentacji (Compose lub XML).
* **Odpowiedzialności:** render stanu, wywoływanie akcji (eventów) do ViewModelu. **Zero logiki biznesowej**.
* **Zależności:** widzi tylko ViewModel (interfejs/publiczny stan).
* **Anti-pattern:** nie wywołujcie Firestore z View.

```kotlin
@Composable
fun RestaurantListScreen(state: RestaurantState, onAction: (RestaurantAction) -> Unit) {
    // render listy, wskaźniki ładowania, błędy
}
```

### 4.3 ViewModel

* **Co to:** „mózg ekranu”.
* **Odpowiedzialności:** pobiera dane z Repository, łączy je (np. z GPS), przygotowuje stan dla View, obsługuje akcje użytkownika.
* **Zależności:** ma dostęp do Repository i ew. pomocniczych serwisów (lokalizacja, formatery).
* **Testowalność:** wysoka (bez Android UI i bez sieci — mock repository).

```kotlin
class RestaurantViewModel(
    private val repo: RestaurantRepository,
    private val location: LocationService
) : ViewModel() {
    val state: StateFlow<RestaurantState> = ...
    fun loadNearby() { ... }
    fun submitReview(rating: Int, text: String) { ... }
}
```

### 4.4 Repository (warstwa danych)

* **Co to:** jedyny „bramkarz” do źródeł danych (Firestore/Storage/Auth + ewentualnie cache).
* **Odpowiedzialności:** wywołania SDK Firebase, mapowanie DTO ↔ Model domenowy, obsługa błędów/retry.
* **Zależności:** Firebase SDK; **ViewModel widzi tylko interfejs repozytorium**.

```kotlin
interface RestaurantRepository {
    suspend fun getNearbyRestaurants(lat: Double, lon: Double): List<Restaurant>
    suspend fun addReview(restaurantId: String, review: Review)
}
```

### 4.5 Serwisy pomocnicze

* **LocationService:** dostarcza współrzędne (GPS).
* **AuthService:** login/logout, dane użytkownika.
* **ImageService:** upload/pobieranie zdjęć (Firebase Storage).
* **Rules/Validation:** lekkie walidacje po stronie klienta (np. długość tekstu recenzji).

### 4.6 Zasady zależności (ważne!)

* **View → ViewModel → Repository → Firebase** (jednokierunkowo).
* **Model domenowy nie zależy od Androida/Firebase.**
* **Wstrzykuj zależności** (np. Hilt) zamiast tworzyć „na dziko” (`new`) w środku klas.
* **Stan UI** zawsze pochodzi z ViewModelu (np. `StateFlow`/`LiveData`).

---

## 5) Minimalny kontrakt danych (Firestore) — orientacyjny

> Kolekcje i pola można rozszerzać; poniżej wystarczy na start.

```
/restaurants (kolekcja)
  {restaurantId} (dokument)
    name: string
    geohash: string            (opcjonalnie, pod zapytania geolokacyjne)
    lat: number
    lon: number
    rating_avg: number
    rating_count: number
    photo_url: string?
    menu: [
      { name: string, price: number, isSpicy: boolean? }
    ]

/restaurants/{restaurantId}/reviews (podkolekcja)
  {reviewId}
    userId: string
    userDisplayName: string
    rating: number (1..5)
    text: string
    photos: [string]?   (URL w Storage)
    created_at: timestamp
```

> **Średnią ocen** aktualizujemy:
> • **prosto (klient):** transakcją Firestore (odczyt `rating_avg` + `rating_count` → zapis nowej średniej),
> • **idealnie (serwer):** Cloud Function (atomowo, odporne na wyścigi).

---

## 6) Szkielet katalogów (propozycja)

```
app/
 └─ src/main/kotlin/com/kebabfinder/
    ├─ ui/                    # View: ekrany, komponenty UI
    │   ├─ map/
    │   ├─ list/
    │   └─ details/
    ├─ viewmodel/             # ViewModel: stan i logika ekranów
    ├─ data/
    │   ├─ model/             # Model domenowy (czysty Kotlin)
    │   ├─ dto/               # Mapowania Firestore <-> domena (Adapter)
    │   ├─ repository/        # Interfejsy + impl. repo (Facade nad Firebase)
    │   └─ remote/            # Firestore/Auth/Storage services (SDK)
    ├─ domain/                # (opc.) Use-case’y, strategie sortowania/filtracji
    ├─ services/              # LocationService, AuthService, ImageService
    ├─ di/                    # konfiguracja Hilt/DI
    └─ utils/                 # Result, Resource, mappers, formatery
```

---

## 7) Wzorce → gdzie je zastosujemy w praktyce

* **Singleton:** `FirebaseProvider`/`FirestoreProvider`.
* **Facade:** `FirestoreService` z prostymi metodami domenowymi.
* **Adapter:** `RestaurantDto ↔ Restaurant`.
* **Builder:** budowanie zapytania Firestore (np. `QueryBuilder().near(lat, lon).sortBy("rating_avg").limit(50)`).
* **Observer:** `StateFlow`/`LiveData` emitujące stany do UI.
* **Strategy:** `SortByDistance`, `SortByRating`, `FilterOpenNow`.
* **Command:** `SubmitReviewCommand`, `FlagReviewCommand` (testujemy bez UI).
* **State:** `UiState.Loading/Content/Error/Empty` dla każdego ekranu.
* **Mediator:** ViewModel scala lokalizację + wyniki z repo + filtr użytkownika.
* **Decorator (opc.):** `CachingRestaurantRepository(repo)` — dodaje cache do bazowego repo.

---

## 8) Szybkie scenariusze przepływu (dla zrozumienia zależności)

### A. „Pokaż kebaby w okolicy”

1. View → `onAppear` → `viewModel.loadNearby()`.
2. VM pobiera GPS z `LocationService`, woła `repository.getNearbyRestaurants(...)`.
3. Repo pyta Firestore, mapuje DTO → Model, zwraca listę.
4. VM emituje `UiState.Content(list)` → View renderuje.

### B. „Dodaj recenzję”

1. View → `onSubmit(rating, text, photos)` do VM.
2. VM waliduje, woła `repository.addReview(...)`.
3. Repo zapisuje dokument w `/reviews`, (opc.) transakcja średniej oceny, (opc.) upload zdjęć do Storage.
4. VM aktualizuje stan (toast/sukces), trigger odświeżenia listy recenzji.

---

## 9) Dobre praktyki (krótko)

* Jednokierunkowy przepływ danych (View ← ViewModel ← Repository).
* Modele domenowe niezależne od Firebase/Android.
* Transakcje Firestore do aktualizacji średniej oceny.
* Indeksy Firestore pod najczęstsze zapytania (np. `rating_avg desc`, `geohash/region`).
* Stany UI jawne (`Loading/Content/Error`).
* DI (Hilt) dla testowalności i wymienności implementacji.
* Minimalny kod w Activity/Fragment — logika w ViewModelach.
* Bezpośredni dostęp do Firebase **tylko** w repo/serwisach.

---

## 10) Słownik pojęć (skrót)

* **MVVM:** wzorzec architektury: `Model`, `View`, `ViewModel`.
* **Repository:** warstwa „danych” izolująca Firebase/Storage/Cache od reszty aplikacji.
* **DTO (Data Transfer Object):** kształt danych z Firestore (np. `Map<String, Any?>`) przed mapowaniem do modelu domenowego.
* **State (UiState):** zamknięty zestaw stanów ekranu, który View renderuje.
* **DI (Dependency Injection):** wstrzykiwanie zależności (Hilt) zamiast tworzenia ich w środku klas.
* **Observer (Flow/LiveData):** reakt. strumienie danych obserwowane przez UI.
* **Facade/Adapter:** uproszczenie i dopasowanie API Firebase do prostych metod domenowych.

---

### „Mapa drogowa”

* **Najpierw:** postawcie szkielet (pakiety, DI, puste interfejsy repo, puste ViewModel + UiState).
* **Potem:** jedna ścieżka użytkownika end-to-end (lista lokali w okolicy).
* **Następnie:** szczegóły (recenzje, zdjęcia, logowanie, sortowania/filtry).
* **Na koniec:** testy, indeksy Firestore, polish UI.

Powodzenia! Jeśli chcecie, mogę dorzucić startowy `README-SETUP.md` (Gradle deps, klucze API, przykładowe reguły Firestore) i szablony klas (`UiState`, `Repository`, `ViewModel`).


# License
This project is proprietary. All rights reserved.
Unauthorized copying or use of this code, via any medium, is strictly prohibited.

