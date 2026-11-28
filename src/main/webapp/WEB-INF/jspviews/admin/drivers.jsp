<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ taglib prefix="fn" uri="jakarta.tags.functions" %>
<c:set var="pageTitle" value="Admin - drivers"/>
<c:set var="isEditing" value="${not empty editingDriver}"/>
<c:set var="formFullName" value="${isEditing ? fn:escapeXml(editingDriver.fullName) : ''}"/>
<c:set var="formTeam" value="${isEditing ? fn:escapeXml(editingDriver.team) : ''}"/>
<c:set var="formCarNumber" value="${isEditing ? editingDriver.carNumber : ''}"/>
<c:set var="formImageUrl" value="${isEditing ? fn:escapeXml(editingDriver.imageUrl) : ''}"/>
<%@ include file="../includes/header.jspf" %>

<section class="page-heading">
    <h1>Drivers (admin)</h1>
    <p class="muted">
        Use the full official name: the API import matches results by this name.
        Deleting a driver also removes their predictions and results and rebuilds the player totals.
    </p>
</section>

<section class="card">
    <h2><c:choose><c:when test="${isEditing}">Edit driver</c:when><c:otherwise>Add a driver</c:otherwise></c:choose></h2>
    <form method="post" action="${pageContext.request.contextPath}/admin/drivers" class="grid-form">
        <c:if test="${isEditing}">
            <input type="hidden" name="action" value="update">
            <input type="hidden" name="driverId" value="${editingDriver.driverId}">
        </c:if>
        <div>
            <label for="fullName">Full name</label>
            <input type="text" id="fullName" name="fullName" required minlength="3" maxlength="80"
                   value="${formFullName}">
        </div>
        <div>
            <label for="team">Team</label>
            <input type="text" id="team" name="team" required minlength="2" maxlength="80"
                   value="${formTeam}">
        </div>
        <div>
            <label for="carNumber">Car number</label>
            <input type="number" id="carNumber" name="carNumber" min="1" max="99" required
                   value="${formCarNumber}">
        </div>
        <div>
            <label for="imageUrl">Picture URL (optional)</label>
            <input type="url" id="imageUrl" name="imageUrl" maxlength="255" value="${formImageUrl}">
        </div>
        <button type="submit" class="primary-button">
            <c:choose><c:when test="${isEditing}">Save changes</c:when><c:otherwise>Add driver</c:otherwise></c:choose>
        </button>
        <c:if test="${isEditing}">
            <a class="secondary-button" href="${pageContext.request.contextPath}/admin/drivers">Cancel</a>
        </c:if>
    </form>
</section>

<section class="card">
    <h2>Roster</h2>
    <c:choose>
        <c:when test="${empty drivers}">
            <p class="muted">No drivers yet.</p>
        </c:when>
        <c:otherwise>
            <table class="data-table">
                <thead>
                <tr><th>#</th><th>Driver</th><th>Team</th><th>Actions</th></tr>
                </thead>
                <tbody>
                <c:forEach var="driver" items="${drivers}">
                    <tr>
                        <td class="position-cell"><c:out value="${driver.carNumber}"/></td>
                        <td><c:out value="${driver.fullName}"/></td>
                        <td><c:out value="${driver.team}"/></td>
                        <td>
                            <div class="admin-actions">
                                <a class="secondary-button"
                                   href="${pageContext.request.contextPath}/admin/drivers?edit=${driver.driverId}">Edit</a>
                                <form method="post" action="${pageContext.request.contextPath}/admin/drivers"
                                      class="inline-form"
                                      onsubmit="return confirm('Delete this driver? Their predictions and results are removed and the player totals are recalculated.');">
                                    <input type="hidden" name="action" value="delete">
                                    <input type="hidden" name="driverId" value="${driver.driverId}">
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
