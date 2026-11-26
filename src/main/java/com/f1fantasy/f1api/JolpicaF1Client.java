package com.f1fantasy.f1api;

import com.f1fantasy.datatransferobjects.ApiSessionResult;
import com.f1fantasy.exceptions.ApiException;
import com.f1fantasy.models.SessionType;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

/**
 * Reads classifications from the Jolpica F1 API (the community successor of the
 * retired Ergast API) using {@code java.net.http.HttpClient} and Gson.
 * <p>
 * Endpoints used:
 * <ul>
 *   <li>{@code GET {base}/{season}/{round}/results.json}</li>
 *   <li>{@code GET {base}/{season}/{round}/qualifying.json}</li>
 * </ul>
 */
public final class JolpicaF1Client implements F1ResultsProvider {

    private final HttpClient httpClient;
    private final String baseUrl;
    private final Duration timeout;

    public JolpicaF1Client(String baseUrl, int timeoutSeconds) {
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        this.timeout = Duration.ofSeconds(timeoutSeconds);
        this.httpClient = HttpClient.newBuilder().connectTimeout(timeout).build();
    }

    @Override
    public List<ApiSessionResult> fetchSessionResults(int season, int round, SessionType session) {
        if (season < 1950 || round < 1) {
            throw new ApiException("Season and round must be valid numbers (season 1950+, round 1+).");
        }
        String endpoint = session == SessionType.QUALIFYING ? "qualifying.json" : "results.json";
        String url = baseUrl + "/" + season + "/" + round + "/" + endpoint;

        String body = request(url);
        return parseResults(body, url);
    }

    private String request(String url) {
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .timeout(timeout)
                .header("Accept", "application/json")
                .GET()
                .build();
        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new ApiException("The F1 API answered with HTTP " + response.statusCode() + " for " + url);
            }
            return response.body();
        } catch (IOException cause) {
            throw new ApiException("Could not reach the F1 API at " + url, cause);
        } catch (InterruptedException cause) {
            Thread.currentThread().interrupt();
            throw new ApiException("The F1 API request was interrupted", cause);
        }
    }

    private List<ApiSessionResult> parseResults(String body, String url) {
        List<ApiSessionResult> results = new ArrayList<>();
        try {
            JsonObject root = JsonParser.parseString(body).getAsJsonObject();
            JsonArray races = root.getAsJsonObject("MRData")
                    .getAsJsonObject("RaceTable")
                    .getAsJsonArray("Races");
            if (races.isEmpty()) {
                throw new ApiException("The F1 API returned no race for " + url);
            }
            JsonArray classifications = races.get(0).getAsJsonObject().getAsJsonArray("Results");
            for (JsonElement element : classifications) {
                ApiSessionResult result = toResult(element.getAsJsonObject());
                if (result != null) {
                    results.add(result);
                }
            }
        } catch (IllegalStateException | NullPointerException cause) {
            throw new ApiException("Unexpected response format from the F1 API (" + url + ")", cause);
        }
        if (results.isEmpty()) {
            throw new ApiException("The F1 API returned an empty classification for " + url);
        }
        return results;
    }

    private ApiSessionResult toResult(JsonObject classification) {
        JsonElement position = classification.get("position");
        JsonObject driver = classification.getAsJsonObject("Driver");
        if (position == null || driver == null) {
            return null;
        }
        String fullName = (text(driver, "givenName") + " " + text(driver, "familyName")).trim();
        String team = classification.has("Constructor")
                ? text(classification.getAsJsonObject("Constructor"), "name")
                : "";
        return new ApiSessionResult(position.getAsInt(), fullName, team);
    }

    private String text(JsonObject object, String key) {
        JsonElement value = object.get(key);
        return value == null || value.isJsonNull() ? "" : value.getAsString();
    }
}
