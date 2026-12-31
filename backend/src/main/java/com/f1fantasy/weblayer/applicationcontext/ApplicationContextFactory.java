package com.f1fantasy.weblayer.applicationcontext;

import com.f1fantasy.configuration.AppConfig;
import com.f1fantasy.dataaccessobjects.DriverDao;
import com.f1fantasy.dataaccessobjects.OfficialResultDao;
import com.f1fantasy.dataaccessobjects.PredictionDao;
import com.f1fantasy.dataaccessobjects.RaceDao;
import com.f1fantasy.dataaccessobjects.UserDao;
import com.f1fantasy.dataaccessobjects.jdbc.JdbcDriverDao;
import com.f1fantasy.dataaccessobjects.jdbc.JdbcOfficialResultDao;
import com.f1fantasy.dataaccessobjects.jdbc.JdbcPredictionDao;
import com.f1fantasy.dataaccessobjects.jdbc.JdbcRaceDao;
import com.f1fantasy.dataaccessobjects.jdbc.JdbcUserDao;
import com.f1fantasy.database.ConnectionProvider;
import com.f1fantasy.database.DriverManagerConnectionProvider;
import com.f1fantasy.f1api.F1ResultsProvider;
import com.f1fantasy.f1api.JolpicaF1Client;
import com.f1fantasy.services.AuthService;
import com.f1fantasy.services.DriverService;
import com.f1fantasy.services.LeaderboardService;
import com.f1fantasy.services.OfficialResultService;
import com.f1fantasy.services.OfficialResultsImportService;
import com.f1fantasy.services.PredictionService;
import com.f1fantasy.services.ProfileService;
import com.f1fantasy.services.RaceService;
import com.f1fantasy.services.ScoringService;
import com.f1fantasy.utilities.PasswordHasher;
import com.f1fantasy.utilities.ScoringRules;

/**
 * Factory for the object graph (Factory pattern).
 * <p>
 * This is the only place where a concrete implementation is named. Everything
 * else receives interfaces, so swapping the database or the F1 provider means
 * editing one method here.
 */
public final class ApplicationContextFactory {

    private ApplicationContextFactory() {
    }

    public static ApplicationContext create() {
        AppConfig configuration = AppConfig.load();

        ConnectionProvider connections = new DriverManagerConnectionProvider(configuration);

        UserDao userDao = new JdbcUserDao();
        DriverDao driverDao = new JdbcDriverDao();
        RaceDao raceDao = new JdbcRaceDao();
        PredictionDao predictionDao = new JdbcPredictionDao();
        OfficialResultDao officialResultDao = new JdbcOfficialResultDao();

        F1ResultsProvider resultsProvider =
                new JolpicaF1Client(configuration.f1ApiBaseUrl(), configuration.f1ApiTimeoutSeconds());

        PasswordHasher passwordHasher = new PasswordHasher();
        ScoringRules scoringRules = new ScoringRules();

        return new ApplicationContext(
                new AuthService(connections, userDao, passwordHasher),
                new ProfileService(connections, userDao),
                new RaceService(connections, raceDao, predictionDao, officialResultDao, userDao),
                new DriverService(connections, driverDao, officialResultDao, predictionDao, userDao),
                new PredictionService(connections, predictionDao, raceDao, driverDao),
                new ScoringService(connections, predictionDao, officialResultDao, userDao, scoringRules),
                new LeaderboardService(connections, userDao, configuration.leaderboardSize()),
                new OfficialResultService(connections, officialResultDao, driverDao),
                new OfficialResultsImportService(connections, driverDao, officialResultDao, resultsProvider));
    }
}
