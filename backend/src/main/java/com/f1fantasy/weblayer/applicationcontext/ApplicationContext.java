package com.f1fantasy.weblayer.applicationcontext;

import com.f1fantasy.services.AuthService;
import com.f1fantasy.services.DriverService;
import com.f1fantasy.services.LeaderboardService;
import com.f1fantasy.services.OfficialResultService;
import com.f1fantasy.services.OfficialResultsImportService;
import com.f1fantasy.services.PredictionService;
import com.f1fantasy.services.ProfileService;
import com.f1fantasy.services.RaceService;
import com.f1fantasy.services.ScoringService;

/**
 * Holds the services the servlets need, already wired together.
 * <p>
 * Created once when the application starts and stored in the
 * {@code ServletContext} (application scope). Servlets never build a DAO or a
 * database connection themselves - they ask this object for the service they
 * need, which keeps the dependency arrows pointing one way only.
 */
public final class ApplicationContext {

    public static final String SERVLET_CONTEXT_ATTRIBUTE = "applicationContext";

    private final AuthService authService;
    private final ProfileService profileService;
    private final RaceService raceService;
    private final DriverService driverService;
    private final PredictionService predictionService;
    private final ScoringService scoringService;
    private final LeaderboardService leaderboardService;
    private final OfficialResultService officialResultService;
    private final OfficialResultsImportService officialResultsImportService;

    public ApplicationContext(AuthService authService,
                              ProfileService profileService,
                              RaceService raceService,
                              DriverService driverService,
                              PredictionService predictionService,
                              ScoringService scoringService,
                              LeaderboardService leaderboardService,
                              OfficialResultService officialResultService,
                              OfficialResultsImportService officialResultsImportService) {
        this.authService = authService;
        this.profileService = profileService;
        this.raceService = raceService;
        this.driverService = driverService;
        this.predictionService = predictionService;
        this.scoringService = scoringService;
        this.leaderboardService = leaderboardService;
        this.officialResultService = officialResultService;
        this.officialResultsImportService = officialResultsImportService;
    }

    public AuthService getAuthService() {
        return authService;
    }

    public ProfileService getProfileService() {
        return profileService;
    }

    public RaceService getRaceService() {
        return raceService;
    }

    public DriverService getDriverService() {
        return driverService;
    }

    public PredictionService getPredictionService() {
        return predictionService;
    }

    public ScoringService getScoringService() {
        return scoringService;
    }

    public LeaderboardService getLeaderboardService() {
        return leaderboardService;
    }

    public OfficialResultService getOfficialResultService() {
        return officialResultService;
    }

    public OfficialResultsImportService getOfficialResultsImportService() {
        return officialResultsImportService;
    }
}
