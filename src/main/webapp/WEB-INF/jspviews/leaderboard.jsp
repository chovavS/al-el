<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Leaderboard"/>
<%@ include file="includes/header.jspf" %>

<section class="page-heading">
    <h1>Top 10</h1>
    <p class="muted">Everyone's points, highest first. The same data is available as JSON at
        <code>/api/leaderboard</code>.</p>
</section>

<section class="card">
    <c:choose>
        <c:when test="${empty leaderboard}">
            <p class="muted">Nobody has scored points yet.</p>
        </c:when>
        <c:otherwise>
            <table class="data-table">
                <thead>
                <tr><th>#</th><th>Player</th><th>Points</th></tr>
                </thead>
                <tbody>
                <c:forEach var="entry" items="${leaderboard}">
                    <tr>
                        <td class="position-cell"><c:out value="${entry.rank}"/></td>
                        <td><c:out value="${entry.username}"/></td>
                        <td class="points"><c:out value="${entry.totalPoints}"/></td>
                    </tr>
                </c:forEach>
                </tbody>
            </table>
        </c:otherwise>
    </c:choose>
</section>

<%@ include file="includes/footer.jspf" %>
