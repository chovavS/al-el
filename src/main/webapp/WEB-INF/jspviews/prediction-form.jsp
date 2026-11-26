<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Prediction"/>
<%@ include file="includes/header.jspf" %>

<section class="page-heading">
    <h1><c:out value="${race.trackName}"/> &mdash; <c:out value="${sessionType.label}"/></h1>
    <p class="muted">Pick the driver you expect in each of the top 10 positions.</p>
</section>

<section class="card">
    <form id="prediction-form" method="post" action="${pageContext.request.contextPath}/predict"
          data-validation="prediction">
        <input type="hidden" name="raceId" value="${race.raceId}">
        <input type="hidden" name="session" value="${sessionType}">

        <table class="data-table prediction-table">
            <thead>
            <tr><th>Position</th><th>Driver</th></tr>
            </thead>
            <tbody>
            <c:forEach var="slot" items="${slots}">
                <tr>
                    <td class="position-cell"><c:out value="${slot.position}"/></td>
                    <td>
                        <select name="position_${slot.position}" class="driver-select"
                                aria-label="Driver for position ${slot.position}">
                            <option value="">&mdash; choose a driver &mdash;</option>
                            <c:forEach var="driver" items="${drivers}">
                                <option value="${driver.driverId}"
                                    <c:if test="${driver.driverId == slot.selectedDriverId}">selected</c:if>>
                                    <c:out value="${driver.fullName}"/> &middot; <c:out value="${driver.team}"/>
                                </option>
                            </c:forEach>
                        </select>
                    </td>
                </tr>
            </c:forEach>
            </tbody>
        </table>

        <p id="prediction-error" class="notice notice-error" hidden>
            Each driver can be chosen only once, and at least one position must be filled.
        </p>

        <div class="button-row">
            <button type="submit" class="primary-button">Save prediction</button>
            <a class="secondary-button" href="${pageContext.request.contextPath}/dashboard">Cancel</a>
        </div>
    </form>
</section>

<%@ include file="includes/footer.jspf" %>
