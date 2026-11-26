<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Dashboard"/>
<%@ include file="includes/header.jspf" %>

<section class="page-heading">
    <h1>Hello, <c:out value="${sessionScope.currentUser.username}"/></h1>
    <p class="muted">Your total:
        <strong class="points"><c:out value="${profile.totalPoints}"/></strong> points
    </p>
</section>

<c:if test="${not empty nextOpenRace}">
    <section class="card">
        <h2>Next race: <c:out value="${nextOpenRace.trackName}"/></h2>
        <p class="muted">
            Qualifying <c:out value="${nextOpenRace.qualifyingDateDisplay}"/> &middot;
            Race <c:out value="${nextOpenRace.raceDateDisplay}"/>
        </p>
        <div class="button-row">
            <a class="primary-button"
               href="${pageContext.request.contextPath}/predict?raceId=${nextOpenRace.raceId}&session=QUALIFYING">Predict qualifying</a>
            <a class="primary-button"
               href="${pageContext.request.contextPath}/predict?raceId=${nextOpenRace.raceId}&session=RACE">Predict race</a>
        </div>

        <h3>Your picks for this race</h3>
        <c:choose>
            <c:when test="${empty myPredictions}">
                <p class="muted">You have not predicted this race yet.</p>
            </c:when>
            <c:otherwise>
                <table class="data-table">
                    <thead>
                    <tr><th>Session</th><th>Position</th><th>Driver</th><th>Points</th></tr>
                    </thead>
                    <tbody>
                    <c:forEach var="prediction" items="${myPredictions}">
                        <tr>
                            <td><c:out value="${prediction.sessionLabel}"/></td>
                            <td><c:out value="${prediction.predictedPosition}"/></td>
                            <td><c:out value="${prediction.driverName}"/></td>
                            <td><c:out value="${prediction.pointsEarned}"/></td>
                        </tr>
                    </c:forEach>
                    </tbody>
                </table>
            </c:otherwise>
        </c:choose>
    </section>
</c:if>

<section class="card">
    <h2>Race calendar</h2>
    <c:choose>
        <c:when test="${empty races}">
            <p class="muted">No races have been published yet.</p>
        </c:when>
        <c:otherwise>
            <table class="data-table">
                <thead>
                <tr><th>Track</th><th>Qualifying</th><th>Race</th><th>Status</th><th>Prediction</th></tr>
                </thead>
                <tbody>
                <c:forEach var="race" items="${races}">
                    <tr>
                        <td><c:out value="${race.trackName}"/></td>
                        <td><c:out value="${race.qualifyingDateDisplay}"/></td>
                        <td><c:out value="${race.raceDateDisplay}"/></td>
                        <td><span class="badge badge-${race.status}"><c:out value="${race.statusLabel}"/></span></td>
                        <td>
                            <c:choose>
                                <c:when test="${race.openForPredictions}">
                                    <a href="${pageContext.request.contextPath}/predict?raceId=${race.raceId}&session=QUALIFYING">Qualifying</a>
                                    &middot;
                                    <a href="${pageContext.request.contextPath}/predict?raceId=${race.raceId}&session=RACE">Race</a>
                                </c:when>
                                <c:otherwise>
                                    <span class="muted">Closed</span>
                                </c:otherwise>
                            </c:choose>
                        </td>
                    </tr>
                </c:forEach>
                </tbody>
            </table>
        </c:otherwise>
    </c:choose>
</section>

<%@ include file="includes/footer.jspf" %>
