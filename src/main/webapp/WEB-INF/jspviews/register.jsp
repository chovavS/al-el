<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Create an account"/>
<%@ include file="includes/header.jspf" %>

<section class="card auth-card">
    <h1>Create an account</h1>
    <p class="lead">One account per player. Username, e-mail and a password of at least 8 characters.</p>

    <c:if test="${not empty registerError}">
        <p class="notice notice-error"><c:out value="${registerError}"/></p>
    </c:if>

    <form method="post" action="${pageContext.request.contextPath}/register" class="stacked-form" novalidate>
        <label for="username">Username</label>
        <input type="text" id="username" name="username" value="<c:out value='${typedUsername}'/>"
               required minlength="3" maxlength="50" pattern="[A-Za-z0-9_]+" autocomplete="username">

        <label for="email">E-mail</label>
        <input type="email" id="email" name="email" value="<c:out value='${typedEmail}'/>"
               required maxlength="120" autocomplete="email">

        <label for="password">Password</label>
        <input type="password" id="password" name="password" required minlength="8"
               maxlength="100" autocomplete="new-password">

        <label for="confirmPassword">Repeat password</label>
        <input type="password" id="confirmPassword" name="confirmPassword" required minlength="8"
               maxlength="100" autocomplete="new-password">

        <button type="submit" class="primary-button">Create account</button>
    </form>

    <p class="muted">Already registered?
        <a href="${pageContext.request.contextPath}/login">Sign in</a>.</p>
</section>

<%@ include file="includes/footer.jspf" %>
