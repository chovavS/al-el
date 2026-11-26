<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Admin - drivers"/>
<%@ include file="../includes/header.jspf" %>

<section class="page-heading">
    <h1>Drivers (admin)</h1>
    <p class="muted">Use the full official name: the API import matches results by this name.</p>
</section>

<section class="card">
    <h2>Add a driver</h2>
    <form method="post" action="${pageContext.request.contextPath}/admin/drivers" class="grid-form">
        <div>
            <label for="fullName">Full name</label>
            <input type="text" id="fullName" name="fullName" required minlength="3" maxlength="80">
        </div>
        <div>
            <label for="team">Team</label>
            <input type="text" id="team" name="team" required minlength="2" maxlength="80">
        </div>
        <div>
            <label for="carNumber">Car number</label>
            <input type="number" id="carNumber" name="carNumber" min="1" max="99" required>
        </div>
        <div>
            <label for="imageUrl">Picture URL (optional)</label>
            <input type="url" id="imageUrl" name="imageUrl" maxlength="255">
        </div>
        <button type="submit" class="primary-button">Add driver</button>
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
                <tr><th>#</th><th>Driver</th><th>Team</th></tr>
                </thead>
                <tbody>
                <c:forEach var="driver" items="${drivers}">
                    <tr>
                        <td class="position-cell"><c:out value="${driver.carNumber}"/></td>
                        <td><c:out value="${driver.fullName}"/></td>
                        <td><c:out value="${driver.team}"/></td>
                    </tr>
                </c:forEach>
                </tbody>
            </table>
        </c:otherwise>
    </c:choose>
</section>

<%@ include file="../includes/footer.jspf" %>
