<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ taglib prefix="fn" uri="jakarta.tags.functions" %>
<c:set var="pageTitle" value="Admin - races"/>
<c:set var="isEditing" value="${not empty editingRace}"/>
<c:set var="formTrackName" value="${isEditing ? fn:escapeXml(editingRace.trackName) : ''}"/>
<c:set var="formQualifyingDate" value="${isEditing ? editingRace.qualifyingDateInput : ''}"/>
<c:set var="formRaceDate" value="${isEditing ? editingRace.raceDateInput : ''}"/>
<%@ include file="../includes/header.jspf" %>

<section class="page-heading">
    <h1>Race calendar (admin)</h1>
    <p class="muted">New weekends start as Open. Deleting a race also deletes its predictions and results.</p>
</section>

<section class="card">
    <h2><c:choose><c:when test="${isEditing}">Edit race weekend</c:when><c:otherwise>Add a race weekend</c:otherwise></c:choose></h2>
    <form method="post" action="${pageContext.request.contextPath}/admin/races" class="grid-form">
        <input type="hidden" name="action" value="${isEditing ? 'update' : 'create'}">
        <c:if test="${isEditing}">
            <input type="hidden" name="raceId" value="${editingRace.raceId}">
        </c:if>
        <div>
            <label for="trackName">Track</label>
            <input type="text" id="trackName" name="trackName" required minlength="3" maxlength="120"
                   value="${formTrackName}">
        </div>
        <div>
            <label for="qualifyingDate">Qualifying</label>
            <input type="datetime-local" id="qualifyingDate" name="qualifyingDate" required
                   value="${formQualifyingDate}">
        </div>
        <div>
            <label for="raceDate">Race</label>
            <input type="datetime-local" id="raceDate" name="raceDate" required value="${formRaceDate}">
        </div>
        <c:if test="${isEditing}">
            <div>
                <label for="status">Status</label>
                <select id="status" name="status">
                    <option value="OPEN" <c:if test="${editingRace.status == 'OPEN'}">selected</c:if>>Open</option>
                    <option value="CLOSED" <c:if test="${editingRace.status == 'CLOSED'}">selected</c:if>>Closed</option>
                    <option value="FINISHED" <c:if test="${editingRace.status == 'FINISHED'}">selected</c:if>>Finished</option>
                </select>
            </div>
        </c:if>
        <button type="submit" class="primary-button">
            <c:choose><c:when test="${isEditing}">Save changes</c:when><c:otherwise>Add race</c:otherwise></c:choose>
        </button>
        <c:if test="${isEditing}">
            <a class="secondary-button" href="${pageContext.request.contextPath}/admin/races">Cancel</a>
        </c:if>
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
                <tr><th>Track</th><th>Qualifying</th><th>Race</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                <c:forEach var="race" items="${races}">
                    <tr>
                        <td><c:out value="${race.trackName}"/></td>
                        <td><c:out value="${race.qualifyingDateDisplay}"/></td>
                        <td><c:out value="${race.raceDateDisplay}"/></td>
                        <td><span class="badge badge-${race.status}"><c:out value="${race.statusLabel}"/></span></td>
                        <td>
                            <div class="admin-actions">
                                <a class="secondary-button"
                                   href="${pageContext.request.contextPath}/admin/races?edit=${race.raceId}">Edit</a>
                                <form method="post" action="${pageContext.request.contextPath}/admin/races"
                                      class="inline-form"
                                      onsubmit="return confirm('Delete this race? Its predictions and results are deleted and the player totals are recalculated.');">
                                    <input type="hidden" name="action" value="delete">
                                    <input type="hidden" name="raceId" value="${race.raceId}">
                                    <button type="submit" class="danger-button">Delete</button>
                                </form>
                            </div>
                        </td>
                    </tr>
                </c:forEach>
                </tbody>
            </table>
        </c:otherwise>
    </c:choose>
</section>

<%@ include file="../includes/footer.jspf" %>
