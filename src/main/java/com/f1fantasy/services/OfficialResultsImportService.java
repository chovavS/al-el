package com.f1fantasy.services;

import com.f1fantasy.f1api.F1ResultsProvider;
import com.f1fantasy.dataaccessobjects.DriverDao;
import com.f1fantasy.dataaccessobjects.OfficialResultDao;
import com.f1fantasy.database.ConnectionProvider;
import com.f1fantasy.datatransferobjects.ApiSessionResult;
import com.f1fantasy.datatransferobjects.ImportReport;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.Driver;
import com.f1fantasy.models.OfficialResult;
import com.f1fantasy.models.SessionType;
import com.f1fantasy.utilities.ScoringRules;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Imports one session's classification from the F1 API into
 * {@code official_results}, matching API drivers to our own rows by name.
 * <p>
 * Unmatched names are reported instead of being silently dropped, so the admin
 * can add the missing driver and import again.
 */
public final class OfficialResultsImportService {

    private final ConnectionProvider connections;
    private final DriverDao driverDao;
    private final OfficialResultDao officialResultDao;
    private final F1ResultsProvider resultsProvider;

    public OfficialResultsImportService(ConnectionProvider connections,
                                        DriverDao driverDao,
                                        OfficialResultDao officialResultDao,
                                        F1ResultsProvider resultsProvider) {
        this.connections = connections;
        this.driverDao = driverDao;
        this.officialResultDao = officialResultDao;
        this.resultsProvider = resultsProvider;
    }

    public ImportReport importSession(int raceId, int season, int round, SessionType sessionType)
            throws ValidationException {
        List<ApiSessionResult> apiResults = resultsProvider.fetchSessionResults(season, round, sessionType);

        try (Connection connection = connections.getConnection()) {
            Map<String, Integer> driverIdByName = indexDriversByName(connection);
            List<OfficialResult> matched = new ArrayList<>();
            List<String> unmatched = new ArrayList<>();

            for (ApiSessionResult apiResult : apiResults) {
                if (!ScoringRules.isPredictablePosition(apiResult.getPosition())) {
                    continue;
                }
                Integer driverId = driverIdByName.get(normalize(apiResult.getDriverName()));
                if (driverId == null) {
                    unmatched.add(apiResult.getDriverName());
                    continue;
                }
                matched.add(new OfficialResult(0, raceId, driverId, sessionType, apiResult.getPosition()));
            }
            if (matched.isEmpty()) {
                throw new ValidationException("import",
                        "None of the drivers returned by the API exist in the database. Import the roster first.");
            }
            boolean imported = storeResults(connection, raceId, sessionType, matched);
            return new ImportReport(raceId, imported ? matched.size() : 0, unmatched);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to import the official results", cause);
        }
    }

    private boolean storeResults(Connection connection, int raceId, SessionType sessionType,
                                 List<OfficialResult> results) throws SQLException {
        boolean autoCommit = connection.getAutoCommit();
        connection.setAutoCommit(false);
        try {
            officialResultDao.deleteByRaceAndSession(connection, raceId, sessionType);
            for (OfficialResult result : results) {
                officialResultDao.insert(connection, result);
            }
            connection.commit();
            return true;
        } catch (SQLException | RuntimeException cause) {
            try {
                connection.rollback();
            } catch (SQLException rollbackFailure) {
                cause.addSuppressed(rollbackFailure);
            }
            throw cause;
        } finally {
            connection.setAutoCommit(autoCommit);
        }
    }

    private Map<String, Integer> indexDriversByName(Connection connection) {
        Map<String, Integer> index = new HashMap<>();
        for (Driver driver : driverDao.findAll(connection)) {
            index.put(normalize(driver.getFullName()), driver.getDriverId());
        }
        return index;
    }

    private String normalize(String name) {
        return name == null ? "" : name.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }
}
