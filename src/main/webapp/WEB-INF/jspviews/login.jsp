<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Sign in"/>
<%@ include file="includes/header.jspf" %>

<section class="card auth-card">
    <h1>Sign in</h1>
    <p class="lead">Predict the top 10 of every session and climb the leaderboard.</p>

    <c:if test="${not empty loginError}">
        <p class="notice notice-error"><c:out value="${loginError}"/></p>
    </c:if>

    <form method="post" action="${pageContext.request.contextPath}/login" class="stacked-form" novalidate>
        <label for="username">Username</label>
        <input type="text" id="username" name="username" value="<c:out value='${typedUsername}'/>"
               required minlength="3" maxlength="50" autocomplete="username" autofocus>

        <label for="password">Password</label>
        <input type="password" id="password" name="password" required minlength="8"
               maxlength="100" autocomplete="current-password">

        <button type="submit" class="primary-button">Sign in</button>
    </form>

    <p class="muted">No account yet?
        <a href="${pageContext.request.contextPath}/register">Create one</a>.</p>
</section>

<%@ include file="includes/footer.jspf" %>
