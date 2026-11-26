<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Admin - races"/>
<%@ include file="../includes/header.jspf" %>

<section class="page-heading">
    <h1>Race calendar (admin)</h1>
</section>

<section class="card">
    <h2>Add a race weekend</h2>
    <form method="post" action="${pageContext.request.contextPath}/admin/races" class="grid-form">
        <input type="hidden" name="action" value="create">
        <div>
            <label for="trackName">Track</label>
            <input type="text" id="trackName" name="trackName" required minlength="3" maxlength="120">
        </div>
        <div>
            <label for="qualifyingDate">Qualifying</label>
            <input type="datetime-local" id="qualifyingDate" name="qualifyingDate" required>
        </div>
        <div>
            <label for="raceDate">Race</label>
            <input type="datetime-local" id="raceDate" name="raceDate" required>
        </div>
        <button type="submit" class="primary-button">Add race</button>
    </form>
</section>

<section class="card">
    <h2>Calendar</h2>
    <c:choose>
        <c:when test="${empty races}">
            <p class="muted">The calendar is empty.</p>
        </c:when>
        <c:otherwise>
            <table class="data-table">
                <thead>
                <tr><th>Track</th><th>Qualifying</th><th>Race</th><th>Status</th><th>Change status</th></tr>
                </thead>
                <tbody>
                <c:forEach var="race" items="${races}">
                    <tr>
                        <td><c:out value="${race.trackName}"/></td>
                        <td><c:out value="${race.qualifyingDateDisplay}"/></td>
                        <td><c:out value="${race.raceDateDisplay}"/></td>
                        <td><span class="badge badge-${race.status}"><c:out value="${race.statusLabel}"/></span></td>
                        <td>
                            <form method="post" action="${pageContext.request.contextPath}/admin/races" class="inline-form">
                                <input type="hidden" name="action" value="status">
                                <input type="hidden" name="raceId" value="${race.raceId}">
                                <select name="status" aria-label="New status for ${race.trackName}">
                                    <option value="OPEN">Open</option>
                                    <option value="CLOSED">Closed</option>
                                    <option value="FINISHED">Finished</option>
                                </select>
                                <button type="submit" class="secondary-button">Update</button>
                            </form>
                        </td>
                    </tr>
                </c:forEach>
                </tbody>
            </table>
        </c:otherwise>
    </c:choose>
</section>

<%@ include file="../includes/footer.jspf" %>
