<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Admin - results"/>
<%@ include file="../includes/header.jspf" %>

<section class="page-heading">
    <h1>Official results (admin)</h1>
</section>

<section class="card">
    <h2>Choose a race</h2>
    <form method="get" action="${pageContext.request.contextPath}/admin/results" class="inline-form">
        <select name="raceId" aria-label="Race">
            <option value="">&mdash; choose a race &mdash;</option>
            <c:forEach var="race" items="${races}">
                <option value="${race.raceId}"
                    <c:if test="${not empty selectedRace and race.raceId == selectedRace.raceId}">selected</c:if>>
                    <c:out value="${race.trackName}"/> (<c:out value="${race.statusLabel}"/>)
                </option>
            </c:forEach>
        </select>
        <button type="submit" class="secondary-button">Open</button>
    </form>
</section>

<c:if test="${not empty selectedRace}">
    <section class="card">
        <h2>Import from the F1 API</h2>
        <p class="muted">Reads the official classification from Jolpica and replaces the stored one.</p>
        <form method="post" action="${pageContext.request.contextPath}/admin/import" class="grid-form">
            <input type="hidden" name="raceId" value="${selectedRace.raceId}">
            <div>
                <label for="season">Season</label>
                <input type="number" id="season" name="season" min="1950" max="2100" required>
            </div>
            <div>
                <label for="round">Round</label>
                <input type="number" id="round" name="round" min="1" max="30" required>
            </div>
            <div>
                <label for="session">Session</label>
                <select id="session" name="session">
                    <option value="QUALIFYING">Qualifying</option>
                    <option value="RACE">Race</option>
                </select>
            </div>
            <button type="submit" class="secondary-button">Import</button>
        </form>
    </section>

    <c:forEach var="sessionBlock" items="${['QUALIFYING', 'RACE']}">
        <section class="card">
            <c:choose>
                <c:when test="${sessionBlock == 'QUALIFYING'}">
                    <h2>Qualifying classification</h2>
                    <c:set var="slotsForSession" value="${qualifyingSlots}"/>
                </c:when>
                <c:otherwise>
                    <h2>Race classification</h2>
                    <c:set var="slotsForSession" value="${raceSlots}"/>
                </c:otherwise>
            </c:choose>

            <form method="post" action="${pageContext.request.contextPath}/admin/results">
                <input type="hidden" name="action" value="save">
                <input type="hidden" name="raceId" value="${selectedRace.raceId}">
                <input type="hidden" name="session" value="${sessionBlock}">
                <table class="data-table prediction-table">
                    <thead>
                    <tr><th>Position</th><th>Driver</th></tr>
                    </thead>
                    <tbody>
                    <c:forEach var="slot" items="${slotsForSession}">
                        <tr>
                            <td class="position-cell"><c:out value="${slot.position}"/></td>
                            <td>
                                <select name="position_${slot.position}" class="driver-select"
                                        aria-label="Position ${slot.position}">
                                    <option value="">&mdash; not classified &mdash;</option>
                                    <c:forEach var="driver" items="${drivers}">
                                        <option value="${driver.driverId}"
                                            <c:if test="${driver.driverId == slot.selectedDriverId}">selected</c:if>>
                                            <c:out value="${driver.fullName}"/>
                                        </option>
                                    </c:forEach>
                                </select>
                            </td>
                        </tr>
                    </c:forEach>
                    </tbody>
                </table>
                <button type="submit" class="primary-button">Save classification</button>
            </form>
        </section>
    </c:forEach>

    <section class="card">
        <h2>Score the race</h2>
        <p class="muted">Compares every prediction with the saved classification and updates the players'
            totals. Running it twice is safe.</p>
        <form method="post" action="${pageContext.request.contextPath}/admin/results" class="inline-form">
            <input type="hidden" name="action" value="score">
            <input type="hidden" name="raceId" value="${selectedRace.raceId}">
            <button type="submit" class="primary-button">Score now</button>
        </form>
    </section>
</c:if>

<%@ include file="../includes/footer.jspf" %>
