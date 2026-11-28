<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Admin console"/>
<%@ include file="../includes/header.jspf" %>

<section class="page-heading">
    <h1>Admin console</h1>
    <p class="muted">
        Signed in as <strong><c:out value="${adminName}"/></strong>.
        This area is restricted to administrators.
    </p>
</section>

<section class="card">
    <h2>League at a glance</h2>
    <table class="data-table">
        <tbody>
        <tr><th>Drivers in the roster</th><td><c:out value="${driverCount}"/></td></tr>
        <tr><th>Race weekends</th><td><c:out value="${raceCount}"/></td></tr>
        <tr><th>Open for predictions</th><td><c:out value="${openRaceCount}"/></td></tr>
        <tr>
            <th>Next open race</th>
            <td>
                <c:choose>
                    <c:when test="${not empty nextRace}">
                        <c:out value="${nextRace.trackName}"/> &middot;
                        <c:out value="${nextRace.raceDateDisplay}"/>
                    </c:when>
                    <c:otherwise>None</c:otherwise>
                </c:choose>
            </td>
        </tr>
        </tbody>
    </table>
</section>

<section class="card">
    <h2>What do you want to change?</h2>
    <div class="button-row">
        <a class="primary-button" href="${pageContext.request.contextPath}/admin/drivers">Drivers</a>
        <a class="primary-button" href="${pageContext.request.contextPath}/admin/races">Race calendar</a>
        <a class="primary-button" href="${pageContext.request.contextPath}/admin/results">Official results</a>
    </div>
    <p class="muted">
        Drivers: change the name, team, car number or picture, or delete a driver.
        Races: change the track, the dates or the status, or delete a race weekend.
        Results: type or import a classification, then score the race.
    </p>
</section>

<%@ include file="../includes/footer.jspf" %>
